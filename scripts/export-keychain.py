# Export the hero keychain for the web: public/models/pbs-keychain.glb from the Blender source (art/ is git-ignored).
# Run: "D:/Blender 5.1.2/blender.exe" -b art/assets/Keychain/pbs_keychain_v16.blend --python scripts/export-keychain.py
# v16 is laid out for a hybrid R3F pipeline: every part has a stable name (Hardware_*, Charm_<Charm>_<Part>), the
# swing pivots stay (Charm_*_Pivot > Hardware_Chains_* + Charm_*_Root), and every material is glTF-native: a flat
# Principled BSDF, lossless PNG textures and, on the macropad case and strap clip, a baked AO map wired to the
# "glTF Material Output" group (exported as occlusionTexture). No transmission / sheen / anisotropy / procedural nodes;
# glass and resin are upgraded in three.js instead. This script drops the studio, lights, camera and bubbles, checks
# the materials, exports with Draco and prints the node tree of the file it wrote.
# Web budget (PBS's perf brief): the .blend keeps the full-resolution source; what makes the file lighter is done
# here, on the unsaved scene, so it can be re-run: no Spotify charm, smaller textures where a pixel diff of the
# rendered hero showed no change, one hardware mesh per charm and one mesh for the C and V keycaps (fewer draw calls).
# Fewer triangles (rings rebuilt with fewer segments, strap / case / keycaps decimated) failed that check: edges and
# the gunmetal's highlights moved by a pixel everywhere (4.9 % of the keychain for the rings alone), so it is not here.
import json
import os
import struct
import tempfile

import bmesh
import bpy
import numpy as np

OUT = "public/models/pbs-keychain.glb"
NODES_OK = {"OUTPUT_MATERIAL", "BSDF_PRINCIPLED", "TEX_IMAGE"}
GLTF_GROUP = "glTF Material Output"

for o in list(bpy.data.objects):
    if o.type in {"LIGHT", "CAMERA"} or o.name.startswith(("Room_", "Float_Bubble")):
        bpy.data.objects.remove(o, do_unlink=True)
    # the Spotify charm is not on the site (the only charm without a link)
    elif "Spotify" in o.name and o.name.startswith(("Charm_", "Hardware_")):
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

OBJ = bpy.data.objects


def evaluated(o):
    bpy.context.view_layer.update()  # the depsgraph must see the edits made so far
    return o.evaluated_get(bpy.context.evaluated_depsgraph_get())


def bake_modifiers(o):
    """Apply the object's modifiers into its mesh (no operators: works headless)."""
    ev = evaluated(o)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
    o.modifiers.clear()
    o.data = me


# Textures: power-of-two sizes that still cover the largest the charm is ever drawn (mipmaps do the rest).
# Keycap legends failed the pixel check at 256 (text edges), so they are one size up. The photo (512) and the strap
# print (1024) failed one size below their source, so they keep it.
TEXTURE_SIZE = {"blue_base_emblem": 512, "keycap_": 512, "ao_": 256}
for img in bpy.data.images:
    size = next((s for k, s in TEXTURE_SIZE.items() if img.name.startswith(k)), None)
    if size and img.size[0] > size:
        img.scale(size, size)

# One hardware mesh per charm (chains + bail + D-ring: same metal, same swing), its origin on the charm's pivot.
for pivot in [o for o in OBJ if o.name.startswith("Charm_") and o.name.endswith("_Pivot")]:
    charm = pivot.name[len("Charm_") : -len("_Pivot")]
    parts = [o for o in OBJ if o.type == "MESH" and o.name.startswith("Hardware_") and charm in o.name]
    bm = bmesh.new()
    for o in parts:
        bake_modifiers(o)
        o.data.transform(pivot.matrix_world.inverted() @ o.matrix_world)
        bm.from_mesh(o.data)
    me = bpy.data.meshes.new(f"Hardware_{charm}")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(parts[0].data.materials[0])
    for o in parts:
        OBJ.remove(o, do_unlink=True)
    hw = OBJ.new(f"Hardware_{charm}", me)
    pivot.users_collection[0].objects.link(hw)
    hw.parent = pivot

# Keycaps C and V: one mesh on one atlas twice as wide as a keycap map (C left, V right), same texels per key.
kc, kv = OBJ["Charm_Macropad_KeyC"], OBJ["Charm_Macropad_KeyV"]
img_c = next(n.image for n in kc.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE")
img_v = next(n.image for n in kv.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE")
s = img_c.size[0]
atlas = bpy.data.images.new("keycap_cv", 2 * s, s, alpha=False)
px = np.empty((s, 2 * s, 4), np.float32)
px[:, :s] = np.array(img_c.pixels[:], np.float32).reshape(s, s, 4)
px[:, s:] = np.array(img_v.pixels[:], np.float32).reshape(s, s, 4)
atlas.pixels.foreach_set(px.ravel())
atlas.filepath_raw = os.path.join(tempfile.mkdtemp(), "keycap_cv.png")
atlas.file_format = "PNG"
atlas.save()
next(n for n in kc.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE").image = atlas
kc.data.materials[0].name = "Keycap_CV"
for o, du in ((kc, 0.0), (kv, 0.5)):
    for d in o.data.uv_layers[0].data:
        d.uv = (d.uv[0] * 0.5 + du, d.uv[1])
bm = bmesh.new()
bm.from_mesh(kc.data)
kv.data.transform(kc.matrix_world.inverted() @ kv.matrix_world)
kv.data.materials[0] = kc.data.materials[0]
bm.from_mesh(kv.data)
bm.to_mesh(kc.data)
bm.free()
OBJ.remove(kv, do_unlink=True)
kc.name = kc.data.name = "Charm_Macropad_KeysCV"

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
for img in bpy.data.images:  # the AO maps at their new size, as PNG (the exporter writes them as 1-channel PNG)
    if img.name.startswith("ao_"):
        img.filepath_raw = os.path.join(tmp, img.name)
        img.file_format = "PNG"
        img.save()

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
acc = doc["accessors"]
n_tris = sum(acc[p["indices"]]["count"] // 3 for m in doc["meshes"] for p in m["primitives"])
print(f"meshes: {len(doc['meshes'])} | primitives: {sum(len(m['primitives']) for m in doc['meshes'])} | triangles: {n_tris}")
