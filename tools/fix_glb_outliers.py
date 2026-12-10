#!/usr/bin/env python3
"""Remove accidentally huge objects from exported GLB scenes.

Blender exports sometimes contain stray curves/cylinders scaled far beyond the
model. The site viewer auto-fits the camera to the whole scene, so one such
object shrinks the tractor to a dot. This tool drops scene-root nodes whose
world-space bounding box is larger than ``--max-size`` (default 80 units).

The original files are not kept by the script: re-export from Blender if you
need them. Only scene roots are filtered; unreferenced meshes stay in the file.

Usage:
    python tools/fix_glb_outliers.py models/*.glb
    python tools/fix_glb_outliers.py models/tractor.glb --max-size 50
"""

from __future__ import annotations

import argparse
import json
import struct
import sys
from pathlib import Path

GLB_MAGIC = 0x46546C67
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942


def load_glb(path: Path):
    data = path.read_bytes()
    magic, version, _length = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC:
        raise ValueError(f"{path.name}: not a GLB")
    offset = 12
    gltf = None
    bin_chunk = b""
    while offset < len(data):
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk = data[offset:offset + chunk_len]
        offset += chunk_len
        if chunk_type == CHUNK_JSON:
            gltf = json.loads(chunk.decode("utf-8"))
        elif chunk_type == CHUNK_BIN:
            bin_chunk = chunk
    if gltf is None:
        raise ValueError(f"{path.name}: no JSON chunk")
    return gltf, bin_chunk


def save_glb(path: Path, gltf: dict, bin_chunk: bytes) -> None:
    payload = json.dumps(gltf, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    payload += b" " * ((4 - len(payload) % 4) % 4)
    binary = bin_chunk + b"\0" * ((4 - len(bin_chunk) % 4) % 4)
    total = 12 + 8 + len(payload) + (8 + len(binary) if binary else 0)
    out = bytearray()
    out += struct.pack("<III", GLB_MAGIC, 2, total)
    out += struct.pack("<II", len(payload), CHUNK_JSON)
    out += payload
    if binary:
        out += struct.pack("<II", len(binary), CHUNK_BIN)
        out += binary
    path.write_bytes(out)


def quat_matrix(q):
    x, y, z, w = q
    return [
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0.0],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0.0],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0.0],
        [0.0, 0.0, 0.0, 1.0],
    ]


def mat_mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def node_matrix(node):
    if "matrix" in node:
        m = node["matrix"]
        return [[m[c * 4 + r] for c in range(4)] for r in range(4)]
    t = node.get("translation", [0, 0, 0])
    r = node.get("rotation", [0, 0, 0, 1])
    s = node.get("scale", [1, 1, 1])
    trans = [[1, 0, 0, t[0]], [0, 1, 0, t[1]], [0, 0, 1, t[2]], [0, 0, 0, 1]]
    scale = [[s[0], 0, 0, 0], [0, s[1], 0, 0], [0, 0, s[2], 0], [0, 0, 0, 1]]
    return mat_mul(trans, mat_mul(quat_matrix(r), scale))


def transform(m, p):
    return [sum(m[i][k] * (p[k] if k < 3 else 1.0) for k in range(4)) for i in range(3)]


def world_matrices(gltf):
    nodes = gltf.get("nodes", [])
    identity = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    result = {}

    def walk(idx, parent):
        m = mat_mul(parent, node_matrix(nodes[idx]))
        result[idx] = m
        for child in nodes[idx].get("children", []):
            walk(child, m)

    for idx in gltf["scenes"][gltf.get("scene", 0)]["nodes"]:
        walk(idx, identity)
    return result


def node_size(gltf, matrices, idx):
    node = gltf["nodes"][idx]
    if "mesh" not in node or idx not in matrices:
        return 0.0
    accessors = gltf["accessors"]
    lo = [float("inf")] * 3
    hi = [float("-inf")] * 3
    for prim in gltf["meshes"][node["mesh"]]["primitives"]:
        acc = accessors[prim["attributes"]["POSITION"]]
        if "min" not in acc:
            continue
        mn, mx = acc["min"], acc["max"]
        for corner in (
            (mn[0] if i & 1 else mx[0], mn[1] if i & 2 else mx[1], mn[2] if i & 4 else mx[2])
            for i in range(8)
        ):
            p = transform(matrices[idx], corner)
            for k in range(3):
                lo[k] = min(lo[k], p[k])
                hi[k] = max(hi[k], p[k])
    if lo[0] == float("inf"):
        return 0.0
    return max(hi[i] - lo[i] for i in range(3))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("files", nargs="+")
    parser.add_argument("--max-size", type=float, default=80.0)
    args = parser.parse_args()

    for name in args.files:
        path = Path(name)
        gltf, bin_chunk = load_glb(path)
        matrices = world_matrices(gltf)
        scene = gltf["scenes"][gltf.get("scene", 0)]
        roots = list(scene["nodes"])
        removed = []
        for idx in roots:
            size = node_size(gltf, matrices, idx)
            if size > args.max_size:
                removed.append((idx, gltf["nodes"][idx].get("name", "?"), size))
        if not removed:
            print(f"{path.name}: nothing above {args.max_size} units")
            continue
        if len(removed) > max(1, len(roots) // 5):
            print(f"{path.name}: refusing to drop {len(removed)} of {len(roots)} roots", file=sys.stderr)
            continue
        drop = {idx for idx, _name, _size in removed}
        scene["nodes"] = [idx for idx in roots if idx not in drop]
        save_glb(path, gltf, bin_chunk)
        for idx, node_name, size in removed:
            print(f"{path.name}: removed node #{idx} {node_name!r} (size {size:.1f})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
