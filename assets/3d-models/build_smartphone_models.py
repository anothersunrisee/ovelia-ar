#!/usr/bin/env python3
"""
Generator 5 Model 3D Beranimasi Pembelajaran Hardware Smartphone (.blend + .glb + EEVEE render)
Untuk proyek smartphone-ar-flashcard (nove.ar — Novelia Harlinda).

Dual-Hierarchy Rig:
- Parent object/empty bernama "Part_<Nama>" tetap statis di frame 1..120 agar aman digeser oleh
  Teardown Slider (0-100%) dan dipilih raycast Three.js.
- Child mesh bergerak bernama "Anim_<Nama>" diberi keyframe lokal (loop 1..120 @ 30fps)
  dan diekspor memakai export_animation_mode='SCENE'.
"""
import json
import math
from pathlib import Path
import numpy as np
import bpy
import bmesh

ROOT = Path(__file__).resolve().parents[2]
BLEND_DIR = ROOT / "assets" / "3d-models" / "blend"
GLB_DIR = ROOT / "assets" / "3d-models" / "glb"
RENDER_DIR = ROOT / "assets" / "3d-models" / "renders"
WEBAR_MODELS = ROOT / "webar" / "models"

for d in (BLEND_DIR, GLB_DIR, RENDER_DIR, WEBAR_MODELS):
    d.mkdir(parents=True, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 120
    scene.render.fps = 30
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720

    # Clean world ambient for EEVEE preview
    world = bpy.data.worlds.new("CleanroomWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.045, 0.052, 0.075, 1.0)
        bg.inputs[1].default_value = 0.85

    # 3-point light for EEVEE renders (lights do not hurt GLB viewer)
    for name, loc, rot_deg, energy, col in [
        ("KeyLight", (2.4, -2.8, 2.5), (58, 0, 38), 160, (1.0, 0.97, 0.93)),
        ("FillLight", (-2.6, -2.0, 1.6), (65, 0, -48), 75, (0.65, 0.85, 1.0)),
        ("RimLight", (0.2, 2.6, 2.2), (125, 0, 180), 110, (0.98, 0.82, 0.58)),
    ]:
        ldata = bpy.data.lights.new(name, type="AREA")
        ldata.energy = energy
        ldata.color = col
        ldata.size = 2.2
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = [math.radians(a) for a in rot_deg]
        scene.collection.objects.link(lobj)


def set_bsdf_input(bsdf, names, value):
    for n in names:
        sock = bsdf.inputs.get(n)
        if sock is not None:
            sock.default_value = value
            return sock
    return None


def make_mat(
    name,
    color=(0.5, 0.5, 0.5, 1.0),
    metallic=0.0,
    roughness=0.4,
    alpha=1.0,
    emission=None,
    emission_strength=0.0,
    image=None,
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")

    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emission == "FROM_IMAGE":
            em_sock = bsdf.inputs.get("Emission Color") or bsdf.inputs.get("Emission")
            if em_sock is not None:
                nt.links.new(tex.outputs["Color"], em_sock)
    else:
        set_bsdf_input(bsdf, ["Base Color"], color)
        if emission is not None:
            set_bsdf_input(bsdf, ["Emission Color", "Emission"], (*emission[:3], 1.0))

    set_bsdf_input(bsdf, ["Metallic"], metallic)
    set_bsdf_input(bsdf, ["Roughness"], roughness)
    set_bsdf_input(bsdf, ["Alpha"], alpha)
    if emission is not None or emission_strength > 0:
        set_bsdf_input(bsdf, ["Emission Strength"], emission_strength)

    if alpha < 0.99:
        mat.blend_method = "BLEND"
    return mat


def apply_box_uv(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    uv_layer = obj.data.uv_layers.active or obj.data.uv_layers.new(name="UVMap")
    mesh = obj.data
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    dx = max(1e-4, max(xs) - min(xs))
    dy = max(1e-4, max(ys) - min(ys))
    dz = max(1e-4, max(zs) - min(zs))
    x0, y0, z0 = min(xs), min(ys), min(zs)
    for poly in mesh.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            if ay >= ax and ay >= az:
                u = (v.x - x0) / dx
                vv = (v.z - z0) / dz
            elif az >= ax and az >= ay:
                u = (v.x - x0) / dx
                vv = (v.y - y0) / dy
            else:
                u = (v.y - y0) / dy
                vv = (v.z - z0) / dz
            uv_layer.data[li].uv = (u, vv)


def make_box(name, size, loc=(0, 0, 0), bevel=0.0, mat=None, parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
    apply_box_uv(obj)
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_cyl(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), verts=48, mat=None, parent=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_torus(name, major_r, minor_r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None):
    bpy.ops.mesh.primitive_torus_add(
        major_segments=56,
        minor_segments=16,
        major_radius=major_r,
        minor_radius=minor_r,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_sphere(name, radius, loc=(0, 0, 0), mat=None, parent=None, segs=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=16, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return obj


def make_rounded_slab(name, w, d, t, radius=0.075, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, hollow=0.0):
    """Create a smooth rounded-corner rectangular slab in local XY extruded +/- t/2 along Z."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent

    bm = bmesh.new()
    hw, hd = w / 2.0, d / 2.0
    r = min(radius, hw * 0.9, hd * 0.9)
    seg = 8

    def rounded_loop(x_half, y_half, rad):
        pts = []
        centers = [
            (x_half - rad, y_half - rad, 0.0, math.pi * 0.5),
            (-(x_half - rad), y_half - rad, math.pi * 0.5, math.pi),
            (-(x_half - rad), -(y_half - rad), math.pi, math.pi * 1.5),
            (x_half - rad, -(y_half - rad), math.pi * 1.5, math.pi * 2.0),
        ]
        for cx, cy, a0, a1 in centers:
            for s in range(seg + 1):
                a = a0 + (a1 - a0) * (s / seg)
                pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
        return pts

    outer_pts = rounded_loop(hw, hd, r)
    n = len(outer_pts)

    if hollow <= 0.0:
        bot_verts = [bm.verts.new((x, y, -t / 2.0)) for x, y in outer_pts]
        top_verts = [bm.verts.new((x, y, t / 2.0)) for x, y in outer_pts]
        bm.faces.new(list(reversed(bot_verts)))
        bm.faces.new(top_verts)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([bot_verts[i], bot_verts[j], top_verts[j], top_verts[i]])
    else:
        ihw = max(0.02, hw - hollow)
        ihd = max(0.02, hd - hollow)
        ir = max(0.01, r - hollow * 0.7)
        inner_pts = rounded_loop(ihw, ihd, ir)
        ob = [bm.verts.new((x, y, -t / 2.0)) for x, y in outer_pts]
        ot = [bm.verts.new((x, y, t / 2.0)) for x, y in outer_pts]
        ib = [bm.verts.new((x, y, -t / 2.0)) for x, y in inner_pts]
        it = [bm.verts.new((x, y, t / 2.0)) for x, y in inner_pts]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([ob[i], ob[j], ot[j], ot[i]])  # outer rim
            bm.faces.new([it[i], it[j], ib[j], ib[i]])  # inner rim
            bm.faces.new([ot[i], ot[j], it[j], it[i]])  # top bezel
            bm.faces.new([ib[i], ib[j], ob[j], ob[i]])  # bottom bezel

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    # Planar UV from local XY
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = mesh.vertices[mesh.loops[li].vertex_index].co
            uv_layer.data[li].uv = ((v.x + hw) / w, (v.y + hd) / d)

    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.shade_smooth()
    obj.select_set(False)
    if mat:
        obj.data.materials.append(mat)
    return obj


def make_empty(name, loc=(0, 0, 0), parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.empty_display_type = "PLAIN_AXES"
    emp.empty_display_size = 0.08
    emp.location = loc
    bpy.context.scene.collection.objects.link(emp)
    if parent:
        emp.parent = parent
    return emp


def key_upward_stream(obj, x, y, z_start, z_end, phase_offset=0.0, peak_scale=(1.0, 1.0, 1.0)):
    """Animate object smoothly flowing from z_start -> z_end with invisible reset via 0.001 scale."""
    steps = 24
    for s in range(steps + 1):
        f = 1 + round((s / steps) * 119)
        u = ((s / steps) + phase_offset) % 1.0
        if u < 0.80:
            t = u / 0.80
            z = z_start + t * (z_end - z_start)
            env = math.sin(t * math.pi)
            sc = (max(0.02, peak_scale[0] * env), max(0.02, peak_scale[1] * env), max(0.02, peak_scale[2] * env))
        else:
            # Invisible reset from top back to bottom at tiny scale
            t_ret = (u - 0.80) / 0.20
            z = z_end - t_ret * (z_end - z_start)
            sc = (0.001, 0.001, 0.001)
        set_key(obj, f, "location", (x, y, z), interp="LINEAR")
        set_key(obj, f, "scale", sc, interp="LINEAR")


def set_key(obj, frame, data_path, val, interp="BEZIER"):
    setattr(obj, data_path, val)
    obj.keyframe_insert(data_path=data_path, frame=frame)
    if obj.animation_data and obj.animation_data.action:
        for fc in obj.animation_data.action.fcurves if hasattr(obj.animation_data.action, "fcurves") else []:
            for kp in fc.keyframe_points:
                kp.interpolation = interp


# ---------- Procedural Numpy Images -> Crisp WebP Textures inside GLB ----------
def make_np_image(name, arr_rgba):
    h, w, _ = arr_rgba.shape
    img = bpy.data.images.new(name, width=w, height=h, alpha=True)
    # Blender stores bottom-to-top
    flat = np.flipud(arr_rgba).astype(np.float32) / 255.0
    img.pixels.foreach_set(flat.ravel())
    img.pack()
    return img


def tex_iphone18_oled(charging_mode=False):
    w, h = 256, 512
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[:, :, :3] = [18, 8, 14]  # Deep burgundy-obsidian OLED base
    arr[:, :, 3] = 255
    yy, xx = np.mgrid[0:h, 0:w]
    # Rich burgundy-rose gold wave wallpaper (iPhone 18 Pro Max Burgundy signature)
    w1 = np.exp(-(((xx - 132) / 96.0) ** 2 + ((yy - 185) / 135.0) ** 2))
    w2 = np.exp(-(((xx - 110) / 85.0) ** 2 + ((yy - 340) / 110.0) ** 2))
    arr[:, :, 0] = np.clip(arr[:, :, 0] + w1 * 185 + w2 * 225, 0, 255)
    arr[:, :, 1] = np.clip(arr[:, :, 1] + w1 * 38 + w2 * 96, 0, 255)
    arr[:, :, 2] = np.clip(arr[:, :, 2] + w1 * 72 + w2 * 118, 0, 255)

    # Signature Dynamic Island Pill at top center
    di_mask = ((np.abs(xx - 128) <= 34) & (np.abs(yy - 28) <= 9)) | (((xx - 94) ** 2 + (yy - 28) ** 2) <= 81) | (((xx - 162) ** 2 + (yy - 28) ** 2) <= 81)
    arr[di_mask, :3] = [4, 4, 6]
    # Tiny front camera lens inside Dynamic Island
    cam_dot = ((xx - 154) ** 2 + (yy - 28) ** 2) <= 20
    arr[cam_dot, :3] = [38, 92, 145]

    if charging_mode:
        # Wireless Charging Qi2 Glowing Emerald/Amber Energy Ring in Center!
        dist = np.hypot(xx - 128, yy - 245)
        ring_outer = (dist >= 46) & (dist <= 58)
        ring_glow = np.exp(-((dist - 52) / 14.0) ** 2)
        arr[:, :, 0] = np.clip(arr[:, :, 0] + ring_glow * 40, 0, 255)
        arr[:, :, 1] = np.clip(arr[:, :, 1] + ring_glow * 210, 0, 255)
        arr[:, :, 2] = np.clip(arr[:, :, 2] + ring_glow * 135, 0, 255)
        arr[ring_outer, :3] = [32, 240, 155]
        # Progress arc & bolt bar inside ring
        arr[225:266, 121:135, :3] = [252, 211, 77]
        arr[332:348, 72:184, :3] = [235, 244, 255]
        arr[364:376, 88:168, :3] = [56, 232, 180]
    else:
        # Lockscreen crisp iOS time block & clean widget strip
        arr[72:118, 66:116, :3] = [250, 236, 240]
        arr[72:118, 138:188, :3] = [250, 236, 240]
        arr[132:142, 76:180, :3] = [244, 182, 198]
        # Clean dock icons
        arr[446:480, 24:232, :3] = [42, 18, 28]
        arr[452:474, 38:62, :3] = [244, 63, 94]
        arr[452:474, 84:108, :3] = [245, 158, 11]
        arr[452:474, 130:154, :3] = [16, 185, 129]
        arr[452:474, 176:200, :3] = [34, 211, 238]

    return make_np_image("Tex_OLED_iPhone18_" + ("Chg" if charging_mode else "UI"), arr)


def tex_oled_ui():
    return tex_iphone18_oled(charging_mode=False)


def tex_pcb_traces():
    w, h = 256, 256
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[:, :, :3] = [14, 46, 36]  # deep solder-mask emerald-slate
    arr[:, :, 3] = 255
    for i in range(16, 240, 16):
        arr[i:i + 2, 18:238, :3] = [34, 112, 82]
    for j in range(24, 240, 24):
        arr[18:238, j:j + 2, :3] = [205, 168, 72]
    # Gold contact pads
    for r in range(32, 224, 32):
        for c in range(32, 224, 32):
            arr[r - 3:r + 3, c - 3:c + 3, :3] = [242, 198, 76]
    return make_np_image("Tex_PCB_Traces", arr)


def tex_amoled_subpixels():
    w, h = 256, 256
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[:, :, :3] = [8, 10, 14]
    arr[:, :, 3] = 255
    for y in range(8, h - 8, 16):
        for x in range(8, w - 8, 16):
            arr[y + 1:y + 6, x + 1:x + 6, :3] = [245, 45, 55]     # Red
            arr[y + 1:y + 12, x + 8:x + 13, :3] = [30, 235, 110]  # Green tall
            arr[y + 8:y + 13, x + 1:x + 6, :3] = [35, 130, 255]   # Blue
    return make_np_image("Tex_AMOLED_Pixels", arr)


def tex_battery_label():
    w, h = 256, 384
    arr = np.zeros((h, w, 4), dtype=np.uint8)
    arr[:, :, :3] = [34, 39, 48]
    arr[:, :, 3] = 255
    arr[12:372, 12:244, :3] = [44, 51, 63]
    arr[44:64, 28:228, :3] = [16, 185, 129]   # Emerald spec band
    arr[86:96, 28:180, :3] = [226, 232, 240]
    arr[108:116, 28:148, :3] = [148, 163, 184]
    arr[134:162, 28:228, :3] = [28, 33, 42]   # 5000mAh block
    arr[140:156, 38:96, :3] = [245, 158, 11]  # Amber badge
    arr[140:156, 108:210, :3] = [241, 245, 249]
    for k in range(195, 310, 18):
        arr[k:k + 5, 34:210, :3] = [100, 116, 139]
    arr[326:344, 28:228, :3] = [239, 68, 68]  # Warning stripe
    return make_np_image("Tex_Battery_Label", arr)


def export_card_assets(slug, render_cam_loc, render_cam_rot_deg):
    blend_path = BLEND_DIR / f"{slug}.blend"
    glb_path = GLB_DIR / f"{slug}.glb"
    web_glb_path = WEBAR_MODELS / f"{slug}.glb"
    render_path = RENDER_DIR / f"{slug}_render.png"

    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))

    # Render frame 35 (active mid-animation showcase)
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 38
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = render_cam_loc
    cam_obj.rotation_euler = [math.radians(a) for a in render_cam_rot_deg]
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    scene.frame_set(35)
    scene.render.filepath = str(render_path)
    bpy.ops.render.render(write_still=True)

    # Remove helper lights/cam before exporting clean GLB
    for obj in list(bpy.data.objects):
        if obj.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(obj, do_unlink=True)

    scene.frame_set(1)
    export_kwargs = dict(
        filepath=str(glb_path),
        export_format="GLB",
        export_draco_mesh_compression_enable=False,
        export_image_format="WEBP",
        export_image_quality=85,
        export_animations=True,
        export_animation_mode="SCENE",
        export_bake_animation=True,
        export_anim_slide_to_zero=True,
        export_anim_scene_split_object=False,
        export_apply=False,
    )
    bpy.ops.export_scene.gltf(**export_kwargs)
    web_glb_path.write_bytes(glb_path.read_bytes())
    print(f"[BUILT] {slug}: GLB={glb_path.stat().st_size:,} bytes, Render={render_path.name}")


# ==============================================================================
# CARD 01 — iPhone 18 Pro Max Burgundy (Full Sandwich Teardown + Breath Anim)
# ==============================================================================
def build_card_01():
    reset_scene()
    m_glass = make_mat("GlassDisplay", (0.76, 0.88, 0.96, 1.0), metallic=0.08, roughness=0.04, alpha=0.22)
    m_oled = make_mat("OLED_iPhone18", image=tex_iphone18_oled(False), roughness=0.14, emission="FROM_IMAGE", emission_strength=1.2)
    # Deep Burgundy / Dark Cherry Anodized Titanium & Matte Back Glass!
    m_burgundy_ti = make_mat("BurgundyTitanium", (0.36, 0.06, 0.14, 1.0), metallic=0.86, roughness=0.26)
    m_burgundy_back = make_mat("BurgundyMatteGlass", (0.28, 0.045, 0.105, 1.0), metallic=0.32, roughness=0.22, alpha=0.98)
    m_burgundy_plateau = make_mat("BurgundyPlateau", (0.33, 0.055, 0.13, 1.0), metallic=0.72, roughness=0.20)
    m_pcb = make_mat("LogicPCB", image=tex_pcb_traces(), metallic=0.12, roughness=0.45)
    m_chip = make_mat("SiliconPackage", (0.09, 0.10, 0.13, 1.0), metallic=0.2, roughness=0.30)
    m_gold = make_mat("GoldPin", (0.94, 0.74, 0.22, 1.0), metallic=0.95, roughness=0.22)
    m_silver = make_mat("TitaniumTrim", (0.74, 0.72, 0.76, 1.0), metallic=0.90, roughness=0.22)
    m_batt = make_mat("BatteryPouch", image=tex_battery_label(), metallic=0.35, roughness=0.38)
    m_copper = make_mat("CopperCoil", (0.85, 0.44, 0.18, 1.0), metallic=0.94, roughness=0.22)
    m_ferrite = make_mat("FerritePad", (0.12, 0.13, 0.16, 1.0), metallic=0.15, roughness=0.65)
    m_led = make_mat("DiagLED", (0.98, 0.28, 0.45, 1.0), emission=(0.98, 0.28, 0.45), emission_strength=2.6)
    m_lens_glass = make_mat("SapphireLens", (0.18, 0.36, 0.56, 1.0), metallic=0.18, roughness=0.05, alpha=0.55)
    m_lidar = make_mat("LiDAR", (0.06, 0.07, 0.09, 1.0), metallic=0.2, roughness=0.12)

    upright = (math.pi / 2, 0, 0)

    # Part 1: Pro Max Rounded Display Assembly (+Z in glTF / -Y in Blender)
    p_disp = make_empty("Part_Display_Panel", (0, -0.056, 0))
    anim_disp = make_empty("Anim_DisplayBreath", (0, 0, 0), parent=p_disp)
    make_rounded_slab("OLED_Active_Layer", 0.62, 1.32, 0.012, radius=0.085, loc=(0, 0.008, 0), rot=upright, mat=m_oled, parent=anim_disp)
    make_rounded_slab("Shell_DisplayGlass", 0.66, 1.37, 0.014, radius=0.095, loc=(0, -0.008, 0), rot=upright, mat=m_glass, parent=anim_disp)
    set_key(anim_disp, 1, "location", (0, 0.0, 0))
    set_key(anim_disp, 60, "location", (0, -0.095, 0))
    set_key(anim_disp, 120, "location", (0, 0.0, 0))

    # Part 2: Burgundy Titanium Rounded Unibody Frame (hollow rim + thin structural web + Pro buttons)
    p_mid = make_empty("Part_Midframe_Alloy", (0, 0, 0))
    make_rounded_slab("Mid_Burgundy_Frame", 0.68, 1.39, 0.076, radius=0.10, loc=(0, 0, 0), rot=upright, mat=m_burgundy_ti, parent=p_mid, hollow=0.034)
    make_rounded_slab("Mid_Web", 0.61, 1.31, 0.014, radius=0.08, loc=(0, 0, 0), rot=upright, mat=m_chip, parent=p_mid)
    # Right side: Power button + Camera Control flush button
    make_box("Power_Button", (0.014, 0.024, 0.11), loc=(0.344, 0, 0.14), bevel=0.004, mat=m_burgundy_ti, parent=p_mid)
    make_box("Camera_Control_Btn", (0.012, 0.022, 0.085), loc=(0.343, 0, -0.22), bevel=0.004, mat=m_silver, parent=p_mid)
    # Left side: Action button + Volume Up/Down
    make_box("Action_Btn", (0.014, 0.022, 0.055), loc=(-0.344, 0, 0.30), bevel=0.004, mat=m_burgundy_ti, parent=p_mid)
    make_box("Vol_Up", (0.014, 0.022, 0.075), loc=(-0.344, 0, 0.18), bevel=0.004, mat=m_burgundy_ti, parent=p_mid)
    make_box("Vol_Down", (0.014, 0.022, 0.075), loc=(-0.344, 0, 0.07), bevel=0.004, mat=m_burgundy_ti, parent=p_mid)
    # USB-C port at bottom
    make_box("USB_C_Port", (0.095, 0.028, 0.024), loc=(0, 0, -0.692), bevel=0.005, mat=m_silver, parent=p_mid)

    # Part 3: Stacked Logic Board (SoC)
    p_pcb = make_empty("Part_Logic_Board", (0.13, 0.024, 0.23))
    make_box("PCB_Main", (0.27, 0.014, 0.44), loc=(0, 0, 0), bevel=0.005, mat=m_pcb, parent=p_pcb)
    make_box("SoC_ASeries", (0.115, 0.014, 0.115), loc=(0, 0.012, 0.04), bevel=0.003, mat=m_chip, parent=p_pcb)
    make_box("EMI_Shield", (0.13, 0.016, 0.14), loc=(-0.03, 0.012, -0.11), bevel=0.004, mat=m_silver, parent=p_pcb)
    anim_led = make_cyl("Anim_SoCPulse", 0.022, 0.008, loc=(0.07, 0.016, 0.16), rot=(math.pi / 2, 0, 0), mat=m_led, parent=p_pcb)
    set_key(anim_led, 1, "scale", (0.8, 0.8, 1.0))
    set_key(anim_led, 60, "scale", (1.35, 1.35, 1.0))
    set_key(anim_led, 120, "scale", (0.8, 0.8, 1.0))

    # Part 4: Li-Ion L-Shaped Battery Pack
    p_bat = make_empty("Part_Battery_Cell", (-0.06, 0.024, -0.17))
    make_box("Battery_Body", (0.38, 0.034, 0.66), loc=(0, 0, 0), bevel=0.01, mat=m_batt, parent=p_bat)
    make_box("Battery_Flex", (0.06, 0.006, 0.12), loc=(0.13, 0, 0.36), bevel=0.002, mat=m_copper, parent=p_bat)

    # Part 5: MagSafe / Qi2 Wireless Coil
    p_qi = make_empty("Part_Wireless_Coil", (-0.02, 0.052, -0.15))
    make_cyl("Ferrite_Back", 0.19, 0.006, loc=(0, -0.004, 0), rot=(math.pi / 2, 0, 0), mat=m_ferrite, parent=p_qi)
    for k, r in enumerate((0.085, 0.115, 0.145, 0.175)):
        make_torus(f"Phone_Qi_Turn_{k}", r, 0.008, loc=(0, 0.004, 0), rot=(math.pi / 2, 0, 0), mat=m_copper, parent=p_qi)

    # Part 6: iPhone 18 Pro Max Full-Width Burgundy Camera Plateau + Triangular Triple Lens + LiDAR + Flash
    # Positioned proud of rear glass so plateau & sapphire lenses remain visibly raised across animation
    p_cam = make_empty("Part_Camera_Array", (0.0, 0.112, 0.43))
    make_rounded_slab("ProMax_Camera_Plateau", 0.60, 0.29, 0.036, radius=0.075, loc=(0, 0, 0), rot=upright, mat=m_burgundy_plateau, parent=p_cam)
    # 3 protruding triple lenses (triangular Pro Max cluster on plateau)
    for idx, cl in enumerate([(-0.185, 0.024, 0.065), (-0.070, 0.024, 0.0), (-0.185, 0.024, -0.065)]):
        make_cyl(f"Cam_Ring_{idx}", 0.054, 0.024, loc=cl, rot=(math.pi / 2, 0, 0), mat=m_silver, parent=p_cam)
        make_cyl(f"Cam_Glass_{idx}", 0.043, 0.026, loc=(cl[0], cl[1] + 0.004, cl[2]), rot=(math.pi / 2, 0, 0), mat=m_lens_glass, parent=p_cam)
        make_cyl(f"Cam_Optic_{idx}", 0.023, 0.016, loc=(cl[0], cl[1] + 0.002, cl[2]), rot=(math.pi / 2, 0, 0), mat=m_chip, parent=p_cam)
    # LiDAR + True Tone Flash cleanly arranged on right side of plateau
    make_cyl("Flash_LED", 0.028, 0.014, loc=(0.205, 0.022, 0.065), rot=(math.pi / 2, 0, 0), mat=m_gold, parent=p_cam)
    make_cyl("LiDAR_Scanner", 0.030, 0.014, loc=(0.205, 0.022, -0.065), rot=(math.pi / 2, 0, 0), mat=m_lidar, parent=p_cam)

    # Part 7: Matte Burgundy Rear Glass + MagSafe Ring (glides cleanly inside plateau clearance)
    p_back = make_empty("Part_Back_Glass", (0, 0.056, 0))
    anim_back = make_empty("Anim_BackBreath", (0, 0, 0), parent=p_back)
    make_rounded_slab("Shell_BackGlass", 0.65, 1.36, 0.015, radius=0.095, loc=(0, 0, 0), rot=upright, mat=m_burgundy_back, parent=anim_back)
    make_torus("MagSafe_Burgundy_Ring", 0.16, 0.010, loc=(-0.02, 0.010, -0.15), rot=(math.pi / 2, 0, 0), mat=m_silver, parent=anim_back)
    set_key(anim_back, 1, "location", (0, 0.0, 0))
    set_key(anim_back, 60, "location", (0, 0.042, 0))
    set_key(anim_back, 120, "location", (0, 0.0, 0))

    export_card_assets("CARD-01_smartphone", (-1.65, 2.05, 0.85), (72, 0, -142))


# ==============================================================================
# CARD 02 — Capacitive Touchscreen & AMOLED Display (Touch Ripple + Grid Scan)
# ==============================================================================
def build_card_02():
    reset_scene()
    m_glass = make_mat("ShellGlass", (0.76, 0.92, 1.0, 1.0), metallic=0.08, roughness=0.05, alpha=0.35)
    m_grid = make_mat("ITO_Electrode", (0.22, 0.85, 0.95, 1.0), metallic=0.85, roughness=0.22, alpha=0.82, emission=(0.1, 0.6, 0.8), emission_strength=0.45)
    m_amoled = make_mat("AMOLED_MatrixTex", image=tex_amoled_subpixels(), roughness=0.22, emission="FROM_IMAGE", emission_strength=1.15)
    m_kapton = make_mat("KaptonFPC", (0.88, 0.46, 0.09, 1.0), metallic=0.18, roughness=0.32)
    m_ddic = make_mat("DDIC_Chip", (0.09, 0.10, 0.13, 1.0), metallic=0.2, roughness=0.35)
    m_gold = make_mat("GoldBond", (0.95, 0.76, 0.24, 1.0), metallic=0.95, roughness=0.2)
    m_pulse = make_mat("TouchCyanPulse", (0.14, 0.92, 1.0, 1.0), alpha=0.85, emission=(0.14, 0.92, 1.0), emission_strength=3.0)
    m_stylus = make_mat("TouchProbe", (0.98, 0.72, 0.18, 1.0), metallic=0.75, roughness=0.18, emission=(0.95, 0.55, 0.1), emission_strength=0.7)

    # Part 1: Cover Glass + Touch Tip Animation
    p_cg = make_empty("Part_Cover_Glass", (0, -0.09, 0.04))
    make_box("Shell_CoverGlass", (0.72, 0.022, 1.16), loc=(0, 0, 0), bevel=0.025, mat=m_glass, parent=p_cg)
    anim_tip = make_cyl("Anim_TouchProbe", 0.055, 0.22, loc=(0.06, -0.14, 0.14), rot=(math.radians(72), 0, 0), mat=m_stylus, parent=p_cg)
    set_key(anim_tip, 1, "location", (0.06, -0.22, 0.14))
    set_key(anim_tip, 35, "location", (0.06, -0.09, 0.14))
    set_key(anim_tip, 65, "location", (0.06, -0.09, 0.14))
    set_key(anim_tip, 120, "location", (0.06, -0.22, 0.14))

    anim_rip = make_torus("Anim_TouchRipple", 0.09, 0.008, loc=(0.06, -0.016, 0.14), rot=(math.pi / 2, 0, 0), mat=m_pulse, parent=p_cg)
    set_key(anim_rip, 1, "scale", (0.15, 0.15, 0.15))
    set_key(anim_rip, 35, "scale", (0.25, 0.25, 1.0))
    set_key(anim_rip, 85, "scale", (2.1, 2.1, 1.0))
    set_key(anim_rip, 120, "scale", (0.15, 0.15, 0.15))

    # Part 2: Capacitive ITO X-Y Grid
    p_ito = make_empty("Part_ITO_Capacitive_Grid", (0, -0.02, 0.04))
    for i in range(-3, 4):
        make_box(f"ITO_Col_{i}", (0.012, 0.004, 1.08), loc=(i * 0.09, 0, 0), mat=m_grid, parent=p_ito)
    for j in range(-5, 6):
        make_box(f"ITO_Row_{j}", (0.64, 0.004, 0.012), loc=(0, 0.005, j * 0.095), mat=m_grid, parent=p_ito)
    anim_sx = make_box("Anim_ScanBarX", (0.024, 0.012, 1.10), loc=(0.06, -0.006, 0), mat=m_pulse, parent=p_ito)
    set_key(anim_sx, 1, "location", (-0.28, -0.006, 0))
    set_key(anim_sx, 60, "location", (0.28, -0.006, 0))
    set_key(anim_sx, 120, "location", (-0.28, -0.006, 0))

    # Part 3: AMOLED Emissive Pixel Stack
    p_amo = make_empty("Part_AMOLED_Emissive", (0, 0.04, 0.04))
    make_box("AMOLED_Layer", (0.68, 0.018, 1.10), loc=(0, 0, 0), bevel=0.012, mat=m_amoled, parent=p_amo)

    # Part 4: Kapton Flex & Display Driver IC (DDIC)
    p_fpc = make_empty("Part_Display_Flex_IC", (0, 0.065, -0.58))
    make_box("FPC_Ribbon", (0.28, 0.012, 0.24), loc=(0, 0, 0), bevel=0.004, mat=m_kapton, parent=p_fpc)
    make_box("DDIC_Chip", (0.18, 0.022, 0.055), loc=(0, -0.012, 0.02), bevel=0.003, mat=m_ddic, parent=p_fpc)
    for p in range(-4, 5):
        make_box(f"Pin_{p}", (0.012, 0.016, 0.045), loc=(p * 0.026, -0.01, -0.10), mat=m_gold, parent=p_fpc)

    export_card_assets("CARD-02_touchscreen", (1.55, -1.95, 0.72), (72, 0, 38))


# ==============================================================================
# CARD 03 — Li-Ion / Li-Po Battery & BMS (Stacked Electrodes + Ion Flow Anim)
# ==============================================================================
def build_card_03():
    reset_scene()
    m_pouch = make_mat("PouchAluShell", image=tex_battery_label(), metallic=0.42, roughness=0.32, alpha=0.52)
    m_anode = make_mat("CopperAnode", (0.86, 0.48, 0.20, 1.0), metallic=0.92, roughness=0.25)
    m_cathode = make_mat("CobaltCathode", (0.18, 0.24, 0.36, 1.0), metallic=0.72, roughness=0.35)
    m_sep = make_mat("SeparatorFilm", (0.88, 0.92, 0.96, 1.0), roughness=0.55, alpha=0.7)
    m_bms = make_mat("BMS_PCB", image=tex_pcb_traces(), roughness=0.42)
    m_chip = make_mat("MosfetIC", (0.08, 0.09, 0.12, 1.0), roughness=0.3)
    m_kapton = make_mat("KaptonFPC", (0.88, 0.45, 0.08, 1.0), roughness=0.32)
    m_gold = make_mat("GoldTerminal", (0.95, 0.76, 0.24, 1.0), metallic=0.95, roughness=0.2)
    m_ion = make_mat("LiIonGlow", (0.12, 0.92, 0.56, 1.0), emission=(0.12, 0.92, 0.56), emission_strength=3.2)

    # Part 1: Outer Pouch Casing (X-Ray target)
    p_pouch = make_empty("Part_Pouch_Casing", (0, -0.04, -0.06))
    make_box("Shell_PouchOuter", (0.74, 0.09, 1.06), loc=(0, 0, 0), bevel=0.025, mat=m_pouch, parent=p_pouch)
    make_box("Crimped_Left", (0.04, 0.015, 1.04), loc=(-0.385, 0, 0), bevel=0.004, mat=m_cathode, parent=p_pouch)
    make_box("Crimped_Right", (0.04, 0.015, 1.04), loc=(0.385, 0, 0), bevel=0.004, mat=m_cathode, parent=p_pouch)

    # Part 2: Anode / Separator / Cathode Interior Stack + Animated Li+ Ions
    p_stack = make_empty("Part_Anode_Cathode_Stack", (0, 0.01, -0.06))
    for k in range(5):
        y_off = -0.028 + k * 0.014
        make_box(f"Anode_{k}", (0.60, 0.004, 0.92), loc=(0, y_off, 0), mat=m_anode, parent=p_stack)
        make_box(f"Sep_{k}", (0.62, 0.003, 0.94), loc=(0, y_off + 0.005, 0), mat=m_sep, parent=p_stack)
        make_box(f"Cathode_{k}", (0.60, 0.004, 0.92), loc=(0, y_off + 0.009, 0), mat=m_cathode, parent=p_stack)

    for i in range(6):
        x_pos = -0.22 + i * 0.088
        ion = make_sphere(f"Anim_Ion_{i}", 0.026, loc=(x_pos, -0.058, -0.36), mat=m_ion, parent=p_stack)
        key_upward_stream(ion, x_pos, -0.058, -0.36, 0.36, phase_offset=(i * 0.17) % 1.0, peak_scale=(1.15, 1.15, 1.15))

    # Part 3: BMS Protection PCB
    p_bms = make_empty("Part_BMS_Circuit_Board", (0, 0.0, 0.54))
    make_box("BMS_Board", (0.68, 0.045, 0.095), loc=(0, 0, 0), bevel=0.005, mat=m_bms, parent=p_bms)
    make_box("MOSFET_1", (0.11, 0.055, 0.06), loc=(-0.18, -0.008, 0.01), mat=m_chip, parent=p_bms)
    make_box("FuelGauge_IC", (0.11, 0.055, 0.06), loc=(0.02, -0.008, 0.01), mat=m_chip, parent=p_bms)
    anim_bms = make_box("Anim_BmsStatusLed", (0.09, 0.062, 0.025), loc=(0.22, -0.012, 0.02), mat=m_ion, parent=p_bms)
    set_key(anim_bms, 1, "scale", (0.3, 1.0, 1.0))
    set_key(anim_bms, 60, "scale", (1.25, 1.0, 1.0))
    set_key(anim_bms, 120, "scale", (0.3, 1.0, 1.0))

    # Part 4: Thermal NTC & FPC Power Connector
    p_ntc = make_empty("Part_Thermal_NTC_Flex", (0.26, -0.03, 0.44))
    make_box("FPC_Power", (0.16, 0.012, 0.24), loc=(0, 0, 0), bevel=0.003, mat=m_kapton, parent=p_ntc)
    make_box("B2B_Header", (0.11, 0.026, 0.06), loc=(0.04, -0.015, -0.09), bevel=0.004, mat=m_gold, parent=p_ntc)

    export_card_assets("CARD-03_battery", (1.60, -2.05, 0.72), (72, 0, 38))


# ==============================================================================
# CARD 04 — Multi-Lens Camera Module (VCM Autofocus & OIS Stabilization Anim)
# ==============================================================================
def build_card_04():
    reset_scene()
    m_barrel = make_mat("MatteBarrel", (0.10, 0.11, 0.14, 1.0), metallic=0.25, roughness=0.42)
    m_can = make_mat("ShellSteelCan", (0.68, 0.72, 0.78, 1.0), metallic=0.92, roughness=0.24, alpha=0.95)
    m_sapphire = make_mat("SapphireOptics", (0.45, 0.84, 0.98, 1.0), metallic=0.08, roughness=0.05, alpha=0.45)
    m_copper = make_mat("CopperWindings", (0.86, 0.45, 0.18, 1.0), metallic=0.94, roughness=0.22)
    m_ir = make_mat("DichroicIRFilter", (0.94, 0.36, 0.68, 1.0), metallic=0.35, roughness=0.08, alpha=0.58, emission=(0.7, 0.18, 0.45), emission_strength=0.45)
    m_cmos = make_mat("CMOS_RainbowDie", (0.14, 0.62, 0.78, 1.0), metallic=0.88, roughness=0.14, emission=(0.12, 0.55, 0.72), emission_strength=0.6)
    m_pcb = make_mat("SensorPCB", image=tex_pcb_traces(), roughness=0.42)
    m_gold = make_mat("GoldPads", (0.95, 0.76, 0.24, 1.0), metallic=0.95, roughness=0.22)

    # Part 1: Multi-Element Sapphire Lens Optics Stack (Z Autofocus Animation!)
    p_lens = make_empty("Part_Lens_Optics_Stack", (0, -0.22, 0.02))
    anim_af = make_empty("Anim_FocusOptics", (0, 0, 0), parent=p_lens)
    make_cyl("Lens_Barrel", 0.30, 0.16, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat=m_barrel, parent=anim_af)
    make_torus("Lens_Bezel_Gold", 0.305, 0.018, loc=(0, -0.08, 0), rot=(math.pi / 2, 0, 0), mat=m_gold, parent=anim_af)
    for k, y_l in enumerate((-0.075, -0.02, 0.035)):
        make_cyl(f"Lens_Elem_{k}", 0.24 - k * 0.02, 0.018, loc=(0, y_l, 0), rot=(math.pi / 2, 0, 0), mat=m_sapphire, parent=anim_af)
    set_key(anim_af, 1, "location", (0, 0.0, 0))
    set_key(anim_af, 45, "location", (0, -0.14, 0))
    set_key(anim_af, 85, "location", (0, 0.04, 0))
    set_key(anim_af, 120, "location", (0, 0.0, 0))

    # Part 2: VCM Voice Coil + OIS Micro-Stabilization Actuator
    p_vcm = make_empty("Part_VCM_OIS_Actuator", (0, 0.0, 0.02))
    make_box("Shell_SteelCan", (0.76, 0.20, 0.76), loc=(0, 0, 0), bevel=0.02, mat=m_can, parent=p_vcm)
    anim_ois = make_empty("Anim_OISCarrier", (0, 0, 0), parent=p_vcm)
    for side in ((-0.28, 0, 0), (0.28, 0, 0), (0, 0, 0.28), (0, 0, -0.28)):
        make_box(f"VoiceCoil_{side[0]:.2f}_{side[2]:.2f}", (0.14, 0.14, 0.14), loc=side, bevel=0.01, mat=m_copper, parent=anim_ois)
    make_torus("OIS_Ring", 0.23, 0.022, loc=(0, 0, 0), rot=(math.pi / 2, 0, 0), mat=m_barrel, parent=anim_ois)
    set_key(anim_ois, 1, "location", (0.0, 0, 0.0))
    set_key(anim_ois, 30, "location", (0.035, 0, 0.028))
    set_key(anim_ois, 60, "location", (-0.035, 0, 0.018))
    set_key(anim_ois, 90, "location", (0.025, 0, -0.032))
    set_key(anim_ois, 120, "location", (0.0, 0, 0.0))

    # Part 3: IR-Cut Dichroic Filter
    p_ir = make_empty("Part_IR_Cut_Filter", (0, 0.18, 0.02))
    make_box("IR_Frame", (0.56, 0.035, 0.56), loc=(0, 0, 0), bevel=0.01, mat=m_barrel, parent=p_ir)
    make_box("IR_Dichroic_Glass", (0.44, 0.014, 0.44), loc=(0, -0.005, 0), bevel=0.004, mat=m_ir, parent=p_ir)

    # Part 4: CMOS Image Sensor Die & Flex
    p_cmos = make_empty("Part_CMOS_Sensor_Die", (0, 0.32, 0.02))
    make_box("CMOS_Substrate", (0.76, 0.04, 0.76), loc=(0, 0, 0), bevel=0.012, mat=m_pcb, parent=p_cmos)
    make_box("CMOS_ActiveDie", (0.42, 0.018, 0.34), loc=(0, -0.024, 0), bevel=0.004, mat=m_cmos, parent=p_cmos)
    make_box("CMOS_FlexCable", (0.30, 0.014, 0.48), loc=(0, 0.01, -0.52), bevel=0.004, mat=m_copper, parent=p_cmos)

    export_card_assets("CARD-04_camera", (1.65, -2.15, 0.78), (70, 0, 38))


# ==============================================================================
# CARD 05 — Wireless Charging Qi (Pad Tx + Flux + iPhone 18 Pro Max Burgundy Di Atasnya!)
# ==============================================================================
def build_card_05():
    reset_scene()
    m_pad = make_mat("ShellTxPad", (0.12, 0.14, 0.19, 1.0), metallic=0.28, roughness=0.30, alpha=0.58)
    m_pad_ring = make_mat("PadTrim", (0.58, 0.62, 0.68, 1.0), metallic=0.88, roughness=0.22)
    m_copper = make_mat("LitzCopper", (0.88, 0.46, 0.18, 1.0), metallic=0.95, roughness=0.2)
    m_ferrite = make_mat("FerriteShield", (0.11, 0.12, 0.15, 1.0), metallic=0.15, roughness=0.68)
    m_pcb = make_mat("PMIC_PCB", image=tex_pcb_traces(), roughness=0.42)
    m_chip = make_mat("RectifierIC", (0.08, 0.09, 0.12, 1.0), roughness=0.3)
    m_gold = make_mat("GoldTerm", (0.95, 0.76, 0.24, 1.0), metallic=0.95, roughness=0.22)
    m_flux_cyan = make_mat("MagneticFluxCyan", (0.13, 0.88, 0.98, 1.0), alpha=0.88, emission=(0.13, 0.88, 0.98), emission_strength=3.4)
    m_flux_amber = make_mat("ChargeAmberGlow", (0.98, 0.65, 0.12, 1.0), emission=(0.98, 0.65, 0.12), emission_strength=2.8)
    m_burgundy_ti = make_mat("BurgundyTiWireless", (0.36, 0.06, 0.14, 1.0), metallic=0.86, roughness=0.26)
    m_burgundy_back = make_mat("ShellPhoneBack", (0.30, 0.05, 0.11, 1.0), metallic=0.25, roughness=0.18, alpha=0.42)
    m_oled_chg = make_mat("OLED_Charging", image=tex_iphone18_oled(True), roughness=0.14, emission="FROM_IMAGE", emission_strength=1.25)
    m_lens_glass = make_mat("SapphireLensW", (0.18, 0.36, 0.56, 1.0), metallic=0.18, roughness=0.05, alpha=0.55)

    # Part 1: Qi Transmitter Charging Pad Base (Bottom Z = -0.38)
    p_pad = make_empty("Part_Qi_Tx_Charging_Pad", (0, 0, -0.38))
    make_cyl("Shell_TxPadTop", 0.50, 0.08, loc=(0, 0, 0), mat=m_pad, parent=p_pad)
    make_torus("Pad_Alloy_Rim", 0.50, 0.015, loc=(0, 0, 0.03), mat=m_pad_ring, parent=p_pad)
    make_box("USB_C_Cable_Plug", (0.12, 0.22, 0.038), loc=(0, 0.55, 0), bevel=0.008, mat=m_pad_ring, parent=p_pad)

    # Part 2: Copper Transmitter Coil (Tx) + Continuous Rising Magnetic Flux Rings -> Into Phone!
    p_tx = make_empty("Part_Copper_Tx_Coil", (0, 0, -0.26))
    for k, rad in enumerate((0.10, 0.15, 0.20, 0.25, 0.30, 0.35)):
        make_torus(f"Tx_Turn_{k}", rad, 0.012, loc=(0, 0, 0), mat=m_copper, parent=p_tx)
    make_box("Tx_SolderLead", (0.055, 0.16, 0.012), loc=(0.22, 0.28, -0.01), mat=m_gold, parent=p_tx)

    for r_idx in range(4):
        ring = make_torus(f"Anim_FluxRing_{r_idx}", 0.23, 0.011, loc=(0, 0, 0.04), mat=m_flux_cyan, parent=p_tx)
        key_upward_stream(ring, 0.0, 0.0, 0.04, 0.40, phase_offset=r_idx * 0.25, peak_scale=(1.12, 1.12, 1.0))

    # Part 3: Copper Receiver Coil (Rx seated inside iPhone back)
    p_rx = make_empty("Part_Copper_Rx_Coil", (0, 0, 0.16))
    for k, rad in enumerate((0.12, 0.165, 0.21, 0.255, 0.30)):
        make_torus(f"Rx_Turn_{k}", rad, 0.008, loc=(0, 0, 0), mat=m_copper, parent=p_rx)
    make_torus("MagSafe_Outer_Loop", 0.34, 0.007, loc=(0, 0, -0.008), mat=m_pad_ring, parent=p_rx)

    # Part 4: Ferrite Magnetic Shield Sheet (between Rx coil & iPhone Battery)
    p_fer = make_empty("Part_Ferrite_Shield_Sheet", (0, 0, 0.21))
    make_cyl("Ferrite_Sheet", 0.36, 0.012, loc=(0, 0, 0), mat=m_ferrite, parent=p_fer)

    # Part 5: Rectifier & Qi PMIC Power Controller Board
    p_pmic = make_empty("Part_Rectifier_PMIC", (0.28, 0.32, 0.24))
    make_box("PMIC_Board", (0.24, 0.30, 0.020), loc=(0, 0, 0), bevel=0.004, mat=m_pcb, parent=p_pmic)
    make_box("Bridge_Rectifier_IC", (0.095, 0.095, 0.022), loc=(0, 0.04, 0.018), mat=m_chip, parent=p_pmic)
    make_box("Resonant_Cap_Bank", (0.10, 0.045, 0.020), loc=(0, -0.08, 0.018), mat=m_gold, parent=p_pmic)
    anim_led = make_sphere("Anim_ChargePulse", 0.026, loc=(-0.07, -0.09, 0.026), mat=m_flux_amber, parent=p_pmic)
    set_key(anim_led, 1, "scale", (0.7, 0.7, 0.7))
    set_key(anim_led, 60, "scale", (1.45, 1.45, 1.45))
    set_key(anim_led, 120, "scale", (0.7, 0.7, 0.7))

    # Part 6: NEW! iPhone 18 Pro Max Burgundy Body Resting Horizontally Above Qi Pad!
    # Centered over the Rx coil (coil sits around y=-0.12 of phone height so camera plateau overhangs upper pad cleanly)
    p_phone = make_empty("Part_iPhone_Housing", (0, 0.14, 0.27))
    make_rounded_slab("Shell_PhoneTiFrame", 0.70, 1.42, 0.074, radius=0.10, loc=(0, 0, 0), mat=m_burgundy_ti, parent=p_phone, hollow=0.034)
    # Translucent Burgundy Back Glass facing DOWN toward Qi Pad so flux waves visibly penetrate into Rx Coil!
    make_rounded_slab("Shell_PhoneBackGlass", 0.67, 1.38, 0.012, radius=0.095, loc=(0, 0, -0.038), mat=m_burgundy_back, parent=p_phone)
    # Burgundy Camera Plateau underside protruding subtly below top edge of phone
    make_rounded_slab("Phone_Cam_Plateau", 0.60, 0.28, 0.032, radius=0.075, loc=(0, 0.45, -0.056), mat=m_burgundy_ti, parent=p_phone)
    for idx, cl in enumerate([(-0.18, 0.51, -0.072), (-0.07, 0.45, -0.072), (-0.18, 0.39, -0.072)]):
        make_cyl(f"Phone_Lens_{idx}", 0.048, 0.018, loc=cl, mat=m_lens_glass, parent=p_phone)
    # Charging OLED Display facing UP with live glowing Qi Battery Pulse!
    make_rounded_slab("Shell_PhoneScreenOLED", 0.64, 1.33, 0.012, radius=0.088, loc=(0, 0, 0.035), mat=m_oled_chg, parent=p_phone)
    anim_ring_ui = make_torus("Anim_ScreenChargeRing", 0.14, 0.008, loc=(0, 0.02, 0.044), mat=m_flux_amber, parent=p_phone)
    set_key(anim_ring_ui, 1, "scale", (0.75, 0.75, 1.0))
    set_key(anim_ring_ui, 60, "scale", (1.15, 1.15, 1.0))
    set_key(anim_ring_ui, 120, "scale", (0.75, 0.75, 1.0))

    export_card_assets("CARD-05_wireless", (1.65, -2.05, 1.02), (62, 0, 42))


def write_manifest():
    manifest = {
        "project": "nove.ar — Hardware Smartphone 3D & WebAR",
        "creator": "Novelia Harlinda",
        "nim": "24050530045",
        "models": [
            {"id": "CARD-01", "file": "CARD-01_smartphone.glb", "slug": "smartphone"},
            {"id": "CARD-02", "file": "CARD-02_touchscreen.glb", "slug": "touchscreen"},
            {"id": "CARD-03", "file": "CARD-03_battery.glb", "slug": "battery"},
            {"id": "CARD-04", "file": "CARD-04_camera.glb", "slug": "camera"},
            {"id": "CARD-05", "file": "CARD-05_wireless.glb", "slug": "wireless"},
        ],
    }
    (GLB_DIR / "models-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    (WEBAR_MODELS / "models-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")


if __name__ == "__main__":
    build_card_01()
    build_card_02()
    build_card_03()
    build_card_04()
    build_card_05()
    write_manifest()
    print("=== ALL 5 ANIMATED SMARTPHONE GLB MODELS COMPLETE ===")
