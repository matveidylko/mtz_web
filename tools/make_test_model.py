"""Generate a tiny test GLB (box tractor) to check the viewer without real assets.

Usage: python tools/make_test_model.py [output.glb]
Not used in production: real models are exported from Blender.
"""

from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

FACES = [
    ((0, 0, 1), [(-0.5, -0.5, 0.5), (0.5, -0.5, 0.5), (0.5, 0.5, 0.5), (-0.5, 0.5, 0.5)]),
    ((0, 0, -1), [(0.5, -0.5, -0.5), (-0.5, -0.5, -0.5), (-0.5, 0.5, -0.5), (0.5, 0.5, -0.5)]),
    ((1, 0, 0), [(0.5, -0.5, 0.5), (0.5, -0.5, -0.5), (0.5, 0.5, -0.5), (0.5, 0.5, 0.5)]),
    ((-1, 0, 0), [(-0.5, -0.5, -0.5), (-0.5, -0.5, 0.5), (-0.5, 0.5, 0.5), (-0.5, 0.5, -0.5)]),
    ((0, 1, 0), [(-0.5, 0.5, 0.5), (0.5, 0.5, 0.5), (0.5, 0.5, -0.5), (-0.5, 0.5, -0.5)]),
    ((0, -1, 0), [(-0.5, -0.5, -0.5), (0.5, -0.5, -0.5), (0.5, -0.5, 0.5), (-0.5, -0.5, 0.5)]),
]

TRIS = [(0, 1, 2), (0, 2, 3)]


def build_mesh():
    positions, normals = [], []
    for normal, corners in FACES:
        for a, b, c in TRIS:
            for index in (a, b, c):
                positions.extend(corners[index])
                normals.extend(normal)
    return positions, normals


def build_glb() -> bytes:
    positions, normals = build_mesh()
    pos_bytes = struct.pack(f"<{len(positions)}f", *positions)
    norm_bytes = struct.pack(f"<{len(normals)}f", *normals)
    binary = pos_bytes + norm_bytes

    vertex_count = len(positions) // 3
    xs = positions[0::3]
    ys = positions[1::3]
    zs = positions[2::3]

    gltf = {
        "asset": {"version": "2.0", "generator": "mtz_web test model"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [
            {"name": "Tractor", "children": [1, 2, 3, 4, 5]},
            {"name": "MTZ_Body", "mesh": 0, "translation": [0, 0.95, 0], "scale": [4.2, 1.1, 1.9]},
            {"name": "Cabin", "mesh": 0, "translation": [-0.7, 2.05, 0], "scale": [1.5, 1.5, 1.7]},
            {"name": "Hood", "mesh": 0, "translation": [1.15, 1.45, 0], "scale": [1.7, 0.6, 1.7]},
            {"name": "Wheels_FL", "mesh": 0, "translation": [1.35, 0.45, 1.05], "scale": [0.9, 0.9, 0.36]},
            {"name": "Wheels_FR", "mesh": 0, "translation": [1.35, 0.45, -1.05], "scale": [0.9, 0.9, 0.36]},
        ],
        "meshes": [
            {"name": "Cube", "primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1}, "material": 0}]}
        ],
        "materials": [
            {
                "name": "MTZ_Body",
                "pbrMetallicRoughness": {
                    "baseColorFactor": [0.72, 0.12, 0.18, 1.0],
                    "metallicFactor": 0.15,
                    "roughnessFactor": 0.55,
                },
            }
        ],
        "accessors": [
            {
                "bufferView": 0,
                "componentType": 5126,
                "count": vertex_count,
                "type": "VEC3",
                "min": [min(xs), min(ys), min(zs)],
                "max": [max(xs), max(ys), max(zs)],
            },
            {"bufferView": 1, "componentType": 5126, "count": vertex_count, "type": "VEC3"},
        ],
        "bufferViews": [
            {"buffer": 0, "byteOffset": 0, "byteLength": len(pos_bytes), "target": 34962},
            {"buffer": 0, "byteOffset": len(pos_bytes), "byteLength": len(norm_bytes), "target": 34962},
        ],
        "buffers": [{"byteLength": len(binary)}],
    }

    json_chunk = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_chunk += b" " * ((4 - len(json_chunk) % 4) % 4)
    binary += b"\x00" * ((4 - len(binary) % 4) % 4)

    total = 12 + 8 + len(json_chunk) + 8 + len(binary)
    header = struct.pack("<III", 0x46546C67, 2, total)
    json_header = struct.pack("<II", len(json_chunk), 0x4E4F534A)
    bin_header = struct.pack("<II", len(binary), 0x004E4942)
    return header + json_header + json_chunk + bin_header + binary


if __name__ == "__main__":
    target = Path(sys.argv[1] if len(sys.argv) > 1 else "models/tractor.glb")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(build_glb())
    print(f"wrote {target} ({target.stat().st_size} bytes)")
