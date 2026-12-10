"""Quick GLB inspector: header, meshes, materials, textures, bounds.

Usage:
    python tools/inspect_glb.py models/*.glb
"""

from __future__ import annotations

import json
import struct
import sys
from pathlib import Path

try:
    from PIL import Image
    import io

    HAVE_PIL = True
except ImportError:  # pragma: no cover
    HAVE_PIL = False

GLB_MAGIC = 0x46546C67
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942


def read_glb(path: Path):
    data = path.read_bytes()
    magic, version, length = struct.unpack_from("<III", data, 0)
    if magic != GLB_MAGIC:
        raise ValueError(f"{path.name}: not a GLB (magic={magic:#x})")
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


def image_bytes(gltf, bin_chunk, image):
    view = image.get("bufferView")
    if view is None:
        return b""
    bv = gltf["bufferViews"][view]
    start = bv.get("byteOffset", 0)
    return bin_chunk[start:start + bv["byteLength"]]


def main(argv):
    files = argv[1:]
    if not files:
        files = [str(p) for p in sorted(Path("models").glob("*.glb"))]
    for name in files:
        path = Path(name)
        gltf, bin_chunk = read_glb(path)
        size_mb = path.stat().st_size / 1024 / 1024

        accessors = gltf.get("accessors", [])
        meshes = gltf.get("meshes", [])
        nodes = gltf.get("nodes", [])
        materials = gltf.get("materials", [])
        images = gltf.get("images", [])

        tris = 0
        prims = 0
        for mesh in meshes:
            for prim in mesh.get("primitives", []):
                prims += 1
                if "indices" in prim:
                    tris += accessors[prim["indices"]]["count"] // 3
                elif "POSITION" in prim.get("attributes", {}):
                    tris += accessors[prim["attributes"]["POSITION"]]["count"] // 3

        lo = [float("inf")] * 3
        hi = [float("-inf")] * 3
        for mesh in meshes:
            for prim in mesh.get("primitives", []):
                idx = prim.get("attributes", {}).get("POSITION")
                if idx is None:
                    continue
                acc = accessors[idx]
                if "min" in acc and "max" in acc:
                    lo = [min(lo[i], acc["min"][i]) for i in range(3)]
                    hi = [max(hi[i], acc["max"][i]) for i in range(3)]

        img_bytes = 0
        dims = []
        for image in images:
            raw = image_bytes(gltf, bin_chunk, image)
            img_bytes += len(raw)
            if HAVE_PIL and raw:
                try:
                    im = Image.open(io.BytesIO(raw))
                    dims.append(f"{im.width}x{im.height}")
                except Exception:
                    pass

        print(f"\n=== {path.name} — {size_mb:.2f} MB ===")
        print(f"generator: {gltf.get('asset', {}).get('generator', '?')}")
        print(f"nodes: {len(nodes)}, meshes: {len(meshes)}, primitives: {prims}, triangles: {tris:,}")
        print(f"materials: {len(materials)}, images: {len(images)} ({img_bytes / 1024 / 1024:.2f} MB, {', '.join(dims[:6])}{'...' if len(dims) > 6 else ''})")
        print("extensions:", ", ".join(gltf.get("extensionsUsed", [])) or "—")
        if lo[0] != float("inf"):
            print(f"bounds min=({lo[0]:.2f}, {lo[1]:.2f}, {lo[2]:.2f}) max=({hi[0]:.2f}, {hi[1]:.2f}, {hi[2]:.2f})")
        names = [n.get("name", "?") for n in nodes]
        if names:
            print("node names:", ", ".join(names[:18]) + ("..." if len(names) > 18 else ""))
        mesh_names = [m.get("name", "?") for m in meshes]
        if mesh_names:
            print("mesh names:", ", ".join(mesh_names[:18]) + ("..." if len(mesh_names) > 18 else ""))
        if materials:
            parts = []
            for mat in materials[:12]:
                factor = mat.get("pbrMetallicRoughness", {}).get("baseColorFactor")
                tex = "tex" if mat.get("pbrMetallicRoughness", {}).get("baseColorTexture") else "no-tex"
                parts.append(f"{mat.get('name', '?')}[{tex}{'' if factor is None else ' rgb=' + ','.join(f'{c:.2f}' for c in factor[:3])}]")
            print("materials:", "; ".join(parts))


if __name__ == "__main__":
    main(sys.argv)
