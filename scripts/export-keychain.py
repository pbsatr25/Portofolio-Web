# Export the hero keychain for the web: public/models/pbs-keychain.glb from the Blender source (art/ is git-ignored).
# Run: "D:/Blender 5.1.2/blender.exe" -b art/assets/Keychain/pbs_keychain_v16.blend --python scripts/export-keychain.py
# v16 is laid out for a hybrid R3F pipeline: every part has a stable name (Hardware_*, Charm_<Charm>_<Part>), the
# swing pivots stay (Charm_*_Pivot > Hardware_Chains_* + Charm_*_Root), and every material is glTF-native: a flat
# Principled BSDF, lossless PNG textures and, on the macropad case and strap clip, a baked AO map wired to the
# "glTF Material Output" group (exported as occlusionTexture). No transmission / sheen / anisotropy / procedural nodes;
# glass and resin are upgraded in three.js instead. This script drops the studio, lights, camera and bubbles, checks
# the materials, exports with Draco and prints the node tree of the file it wrote.
import json
import os
import struct
import tempfile

import bpy

OUT = "public/models/pbs-keychain.glb"
NODES_OK = {"OUTPUT_MATERIAL", "BSDF_PRINCIPLED", "TEX_IMAGE"}
GLTF_GROUP = "glTF Material Output"

for o in list(bpy.data.objects):
    if o.type in {"LIGHT", "CAMERA"} or o.name.startswith(("Room_", "Float_Bubble")):
        bpy.data.objects.remove(o, do_unlink=True)

used = sorted({s.material.name for o in bpy.data.objects if o.type == "MESH" for s in o.material_slots if s.material})
problems = []
for name in used:
    nt = bpy.data.materials[name].node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    extra = [n.type for n in nt.nodes if n.type not in NODES_OK and not (n.type == "GROUP" and n.node_tree.name == GLTF_GROUP)]
    vals = {k: bsdf.inputs[k].default_value for k in ("Transmission Weight", "Sheen Weight", "Anisotropic", "Emission Strength")}
    if extra or any(v > 0 for v in vals.values()):
        problems.append((name, extra, vals))
print(f"materials: {len(used)} | transmission>0, sheen>0, anisotropic>0, emission>0 or procedural nodes: {len(problems)}")
for p in problems:
    print("  PROBLEM", p)
if problems:
    raise SystemExit("material audit failed, not exporting")

# WebP for the colour textures (the 1024 px photo alone was 1.1 MB as PNG). Not via export_image_format="WEBP": the
# exporter re-encodes the AO maps as 1-channel images, which WebP cannot hold, and drops them. So the colour textures
# are written as WebP files first and the export (AUTO) copies every file as it is; the AO maps stay PNG.
tmp = tempfile.mkdtemp()
settings = bpy.context.scene.render.image_settings
settings.file_format, settings.color_mode, settings.quality = "WEBP", "RGBA", 90  # q90 keeps the photo crisp
for img in bpy.data.images:
    if img.filepath and not img.name.startswith("ao_"):
        path = os.path.join(tmp, os.path.splitext(img.name)[0] + ".webp")
        img.save_render(path)
        img.filepath = path
        img.reload()

bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=True, export_tangents=False,
    export_cameras=False, export_lights=False, export_extras=False,
    export_image_format="AUTO",
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
)
print("exported", OUT)

with open(OUT, "rb") as f:
    f.read(12)
    length, _ = struct.unpack("<II", f.read(8))
    doc = json.loads(f.read(length))
nodes = doc["nodes"]


def show(i, depth=0):
    n = nodes[i]
    mesh = ""
    if "mesh" in n:
        prims = doc["meshes"][n["mesh"]]["primitives"]
        mats = [doc["materials"][p["material"]]["name"] for p in prims if "material" in p]
        mesh = f"  [mesh: {', '.join(mats)}]"
    print("  " * depth + n.get("name", f"node{i}") + mesh)
    for c in n.get("children", []):
        show(c, depth + 1)


print("--- node tree ---")
for i in doc["scenes"][0]["nodes"]:
    show(i)
