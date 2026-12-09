# Export the About-section ID badge for the web: public/models/pbs-lanyard.glb from the Blender source (art/ is
# git-ignored), plus a full-quality copy next to the .blend.
# Run: "D:/Blender 5.1.2/blender.exe" -b art/assets/Lanyard/pbs_lanyard_v2.blend --python scripts/export-lanyard.py
# No Draco (Lanyard.tsx loads the GLB without a Draco decoder). Only visible objects are exported, so the hidden
# Slot_Cutter still punches the card slot through the booleans but is not in the file. The card photo is the one
# large texture; in the web copy it is re-encoded to JPEG (it has no alpha the material uses).
import json
import os
import struct
import tempfile

import bpy

FULL = "art/assets/Lanyard/pbs_lanyard_v2.glb"
WEB = "public/models/pbs-lanyard.glb"
JPEG_QUALITY = 88

bpy.ops.export_scene.gltf(
    filepath=FULL, export_format="GLB", use_visible=True, export_apply=True, export_yup=True,
    export_texcoords=True, export_normals=True, export_tangents=False,
    export_cameras=False, export_lights=False, export_extras=False, export_image_format="AUTO",
)
print("exported", FULL, os.path.getsize(FULL) // 1024, "KB")


def read_glb(path):
    with open(path, "rb") as f:
        data = f.read()
    jlen = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + jlen])
    blen = struct.unpack_from("<I", data, 20 + jlen)[0]
    return doc, data[28 + jlen:28 + jlen + blen]


def write_glb(path, doc, views):
    out, pos = bytearray(), 0
    for i, chunk in enumerate(views):
        doc["bufferViews"][i]["byteOffset"] = pos
        doc["bufferViews"][i]["byteLength"] = len(chunk)
        out += chunk
        out += b"\0" * (-len(out) % 4)
        pos = len(out)
    doc["buffers"][0]["byteLength"] = len(out)
    js = json.dumps(doc, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(out)))
        f.write(struct.pack("<II", len(js), 0x4E4F534A) + js)
        f.write(struct.pack("<II", len(out), 0x004E4942) + bytes(out))


doc, binary = read_glb(FULL)
views = [binary[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in doc["bufferViews"]]
photo = next(i for i in doc["images"] if i.get("name", "").startswith("card_photo"))
src = next(im for im in bpy.data.images if im.name.startswith(photo["name"]))
scene = bpy.context.scene
s = scene.render.image_settings
s.file_format, s.color_mode, s.quality = "JPEG", "RGB", JPEG_QUALITY
tmp = os.path.join(tempfile.gettempdir(), "pbs_card_photo.jpg")
src.save_render(tmp, scene=scene)
with open(tmp, "rb") as f:
    views[photo["bufferView"]] = f.read()
photo["mimeType"] = "image/jpeg"
write_glb(WEB, doc, views)
print("exported", WEB, os.path.getsize(WEB) // 1024, "KB")
for im in doc["images"]:
    print("  image", im.get("name"), im["mimeType"], len(views[im["bufferView"]]) // 1024, "KB")
print("  nodes", [n["name"] for n in doc["nodes"]])
