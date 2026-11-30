#!/usr/bin/env python3
"""Generate temporary low-poly GLB placeholders for the 3D viewer.

These are NOT the final models: they only keep the viewer, attachment slots,
colour switch and explode mode testable until the real Blender exports arrive.
Run:  python tools/make_placeholder_models.py
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"

# ---------------------------------------------------------------- materials

MATERIALS = [
    ("MTZ_Body_Red", [0.72, 0.10, 0.14, 1.0], 0.15, 0.55),
    ("Rubber", [0.055, 0.06, 0.065, 1.0], 0.0, 0.95),
    ("Metal", [0.52, 0.55, 0.53, 1.0], 0.75, 0.42),
    ("Glass", [0.55, 0.70, 0.78, 1.0], 0.0, 0.15),
    ("Accent", [0.85, 0.68, 0.22, 1.0], 0.2, 0.5),
    ("Dark", [0.11, 0.12, 0.13, 1.0], 0.2, 0.7),
]
MAT = {name: i for i, (name, *_rest) in enumerate(MATERIALS)}


def rotate(vertices, normals, rx=0.0, ry=0.0, rz=0.0):
    """Rotate vertices and normals around X, then Y, then Z (degrees)."""
    ax, ay, az = (math.radians(v) for v in (rx, ry, rz))
    cx, sx = math.cos(ax), math.sin(ax)
    cy, sy = math.cos(ay), math.sin(ay)
    cz, sz = math.cos(az), math.sin(az)

    def apply(p):
        x, y, z = p
        y, z = y * cx - z * sx, y * sx + z * cx
        x, z = x * cy + z * sy, -x * sy + z * cy
        x, y = x * cz - y * sz, x * sz + y * cz
        return (x, y, z)

    return [apply(p) for p in vertices], [apply(n) for n in normals]


def box(sx, sy, sz):
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    faces = [
        ((1, 0, 0), [(hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz), (hx, -hy, hz)]),
        ((-1, 0, 0), [(-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz), (-hx, -hy, -hz)]),
        ((0, 1, 0), [(-hx, hy, -hz), (hx, hy, -hz), (hx, hy, hz), (-hx, hy, hz)]),
        ((0, -1, 0), [(-hx, -hy, hz), (hx, -hy, hz), (hx, -hy, -hz), (-hx, -hy, -hz)]),
        ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
        ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
    ]
    positions, normals, indices = [], [], []
    for normal, corners in faces:
        base = len(positions)
        positions.extend(corners)
        normals.extend([normal] * 4)
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return positions, normals, indices


def cylinder(radius, length, segments=18, axis="x"):
    positions, normals, indices = [], [], []
    half = length / 2

    def place(x, y, z):
        if axis == "x":
            return (x, y, z)
        if axis == "y":
            return (z, x, y)
        return (x, z, y)

    def normal(nx, ny, nz):
        return place(nx, ny, nz)

    ring = []
    for i in range(segments):
        angle = 2 * math.pi * i / segments
        ring.append((math.cos(angle), math.sin(angle)))

    # Side: two rings.
    start = 0
    for sign in (-1, 1):
        for cos_a, sin_a in ring:
            positions.append(place(sign * half, radius * cos_a, radius * sin_a))
            normals.append(normal(0, cos_a, sin_a))
    for i in range(segments):
        a = i
        b = (i + 1) % segments
        indices.extend([start + a, start + b, start + segments + b, start + a, start + segments + b, start + segments + a])

    # Caps.
    for sign in (-1, 1):
        center = len(positions)
        positions.append(place(sign * half, 0, 0))
        normals.append(normal(sign, 0, 0))
        base = len(positions)
        for cos_a, sin_a in ring:
            positions.append(place(sign * half, radius * cos_a, radius * sin_a))
            normals.append(normal(sign, 0, 0))
        for i in range(segments):
            a = base + i
            b = base + (i + 1) % segments
            if sign > 0:
                indices.extend([center, a, b])
            else:
                indices.extend([center, b, a])
    return positions, normals, indices


# ---------------------------------------------------------------- model parts

def part(name, geometry, material, translation=(0, 0, 0), rotation=(0, 0, 0)):
    positions, normals, indices = geometry
    if any(rotation):
        positions, normals = rotate(positions, normals, *rotation)
    return {
        "name": name,
        "positions": positions,
        "normals": normals,
        "indices": indices,
        "material": MAT[material],
        "translation": translation,
    }


def tractor():
    return [
        part("Body", box(2.0, 0.8, 3.4), "MTZ_Body_Red", (0, 1.0, 0)),
        part("Hood", box(1.0, 0.55, 1.5), "MTZ_Body_Red", (0, 1.55, 1.0)),
        part("Cabin", box(1.25, 1.15, 1.25), "MTZ_Body_Red", (0, 1.95, -0.6)),
        part("CabinGlass", box(1.06, 0.55, 1.27), "Glass", (0, 2.05, -0.6)),
        part("Roof", box(1.4, 0.12, 1.4), "MTZ_Body_Red", (0, 2.56, -0.6)),
        part("Exhaust", cylinder(0.06, 0.9, 12, "y"), "Dark", (0.42, 2.0, 1.0)),
        part("FrontAxle", box(2.1, 0.12, 0.12), "Metal", (0, 0.55, 1.05)),
        part("Wheel_FL", cylinder(0.55, 0.32), "Rubber", (-1.0, 0.55, 1.05)),
        part("Wheel_FR", cylinder(0.55, 0.32), "Rubber", (1.0, 0.55, 1.05)),
        part("Wheel_RL", cylinder(0.82, 0.45), "Rubber", (-1.05, 0.82, -1.0)),
        part("Wheel_RR", cylinder(0.82, 0.45), "Rubber", (1.05, 0.82, -1.0)),
        part("Fender_L", box(0.16, 0.08, 1.5), "MTZ_Body_Red", (-1.05, 1.7, -1.0)),
        part("Fender_R", box(0.16, 0.08, 1.5), "MTZ_Body_Red", (1.05, 1.7, -1.0)),
        part("Seat", box(0.5, 0.5, 0.42), "Dark", (0, 1.62, -0.45)),
    ]


def plow():
    return [
        part("PlowFrame", box(0.12, 0.12, 1.4), "Metal", (0, 0.55, -2.3)),
        part("PlowBeam", box(2.2, 0.12, 0.12), "Metal", (0, 0.55, -2.95)),
        part("PlowBlade_L", box(0.6, 0.55, 0.08), "Metal", (-0.75, 0.35, -2.95), (25, 0, 0)),
        part("PlowBlade_C", box(0.6, 0.55, 0.08), "Metal", (0, 0.35, -2.95), (25, 0, 0)),
        part("PlowBlade_R", box(0.6, 0.55, 0.08), "Metal", (0.75, 0.35, -2.95), (25, 0, 0)),
    ]


def blade():
    return [
        part("BladeArm_L", box(0.1, 0.1, 1.3), "Metal", (-0.7, 0.6, 2.0)),
        part("BladeArm_R", box(0.1, 0.1, 1.3), "Metal", (0.7, 0.6, 2.0)),
        part("BladeMoldboard", box(2.3, 0.75, 0.12), "MTZ_Body_Red", (0, 0.55, 2.65)),
        part("BladeEdge", box(2.3, 0.12, 0.18), "Metal", (0, 0.16, 2.65)),
    ]


def trailer():
    return [
        part("TrailerBed", box(1.8, 0.25, 2.6), "MTZ_Body_Red", (0, 0.95, -3.3)),
        part("TrailerSide_L", box(0.08, 0.45, 2.6), "MTZ_Body_Red", (-0.86, 1.3, -3.3)),
        part("TrailerSide_R", box(0.08, 0.45, 2.6), "MTZ_Body_Red", (0.86, 1.3, -3.3)),
        part("TrailerFront", box(1.8, 0.45, 0.08), "MTZ_Body_Red", (0, 1.3, -4.6)),
        part("TrailerDrawbar", box(0.12, 0.12, 1.6), "Metal", (0, 0.6, -1.8)),
        part("TrailerWheel_FL", cylinder(0.42, 0.3), "Rubber", (-0.95, 0.42, -4.0)),
        part("TrailerWheel_FR", cylinder(0.42, 0.3), "Rubber", (0.95, 0.42, -4.0)),
        part("TrailerWheel_RL", cylinder(0.42, 0.3), "Rubber", (-0.95, 0.42, -2.6)),
        part("TrailerWheel_RR", cylinder(0.42, 0.3), "Rubber", (0.95, 0.42, -2.6)),
    ]


def mower():
    return [
        part("MowerArm", box(0.12, 0.12, 1.4), "Metal", (0.7, 0.6, 0.4)),
        part("MowerDeck", box(1.9, 0.28, 1.3), "MTZ_Body_Red", (1.55, 0.45, -0.2)),
        part("MowerRotor", cylinder(0.32, 1.6), "Metal", (1.55, 0.38, -0.2)),
        part("MowerWheel_L", cylinder(0.22, 0.15), "Rubber", (0.75, 0.22, -0.75)),
        part("MowerWheel_R", cylinder(0.22, 0.15), "Rubber", (2.35, 0.22, -0.75)),
        part("MowerGuard", box(1.9, 0.1, 0.12), "Accent", (1.55, 0.6, -0.82)),
    ]


MODEL_FILES = {
    "tractor": tractor,
    "plow": plow,
    "blade": blade,
    "trailer": trailer,
    "mower": mower,
}


# ---------------------------------------------------------------- GLB writer

def build_glb(parts):
    binary = bytearray()
    buffer_views = []
    accessors = []
    meshes = []
    nodes = []

    def add_accessor(data: bytes, component_type: int, count: int, kind: str, minmax=None):
        while len(binary) % 4:
            binary.append(0)
        offset = len(binary)
        binary.extend(data)
        buffer_views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data)})
        accessor = {
            "bufferView": len(buffer_views) - 1,
            "componentType": component_type,
            "count": count,
            "type": kind,
        }
        if minmax:
            accessor["min"], accessor["max"] = minmax
        accessors.append(accessor)
        return len(accessors) - 1

    for part_data in parts:
        positions = part_data["positions"]
        normals = part_data["normals"]
        indices = part_data["indices"]

        pos_data = b"".join(struct.pack("<3f", *p) for p in positions)
        nrm_data = b"".join(struct.pack("<3f", *n) for n in normals)
        idx_data = b"".join(struct.pack("<H", i) for i in indices)

        mins = [min(p[i] for p in positions) for i in range(3)]
        maxs = [max(p[i] for p in positions) for i in range(3)]
        pos_acc = add_accessor(pos_data, 5126, len(positions), "VEC3", (mins, maxs))
        nrm_acc = add_accessor(nrm_data, 5126, len(normals), "VEC3")
        idx_acc = add_accessor(idx_data, 5123, len(indices), "SCALAR")

        meshes.append(
            {
                "name": part_data["name"],
                "primitives": [
                    {
                        "attributes": {"POSITION": pos_acc, "NORMAL": nrm_acc},
                        "indices": idx_acc,
                        "material": part_data["material"],
                    }
                ],
            }
        )
        node = {"name": part_data["name"], "mesh": len(meshes) - 1}
        if any(part_data["translation"]):
            node["translation"] = list(part_data["translation"])
        nodes.append(node)

    gltf = {
        "asset": {"version": "2.0", "generator": "mtz-web placeholder models"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": [
            {
                "name": name,
                "pbrMetallicRoughness": {
                    "baseColorFactor": color,
                    "metallicFactor": metallic,
                    "roughnessFactor": roughness,
                },
            }
            for name, color, metallic, roughness in MATERIALS
        ],
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(binary)}],
    }

    while len(binary) % 4:
        binary.append(0)

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4:
        json_bytes += b" "

    total = 12 + 8 + len(json_bytes) + 8 + len(binary)
    out = bytearray()
    out += struct.pack("<III", 0x46546C67, 2, total)
    out += struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
    out += struct.pack("<II", len(binary), 0x004E4942) + bytes(binary)
    return bytes(out)


def main():
    MODELS.mkdir(exist_ok=True)
    for name, builder in MODEL_FILES.items():
        data = build_glb(builder())
        target = MODELS / f"{name}.glb"
        target.write_bytes(data)
        print(f"  {target.name:14s} {len(data) / 1024:6.1f} KB")


if __name__ == "__main__":
    main()
