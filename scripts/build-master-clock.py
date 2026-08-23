"""Generate the Master Clock hero asset and export it as a self-contained GLB.

Run with:
  blender --background --python scripts/build-master-clock.py
"""

from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "models" / "master-clock.glb"
SOURCE_BLEND = Path("/tmp/master-clock-source.blend")


def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for datablock in list(datablocks):
            datablocks.remove(datablock)


def material(name, base, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*base, 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def empty(name, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 0.24
    obj.location = location
    bpy.context.collection.objects.link(obj)
    return obj


def attach(obj, parent):
    world = obj.matrix_world.copy()
    obj.parent = parent
    obj.matrix_world = world
    return obj


def finish_mesh(obj, mat, bevel=0.04, smooth=True):
    obj.data.materials.append(mat)
    if bevel:
        modifier = obj.modifiers.new("machined_bevel", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
        modifier.limit_method = "ANGLE"
        modifier.angle_limit = math.radians(30)
        modifier.harden_normals = True
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def box(name, location, scale, mat, parent=None, bevel=0.04, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    obj.scale = (scale[0] / 2, scale[1] / 2, scale[2] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish_mesh(obj, mat, bevel, smooth=False)
    return attach(obj, parent) if parent else obj


def cylinder(name, location, radius, depth, mat, parent=None, rotation=(0, 0, 0), vertices=32, bevel=0.025):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.object
    obj.name = name
    finish_mesh(obj, mat, bevel)
    return attach(obj, parent) if parent else obj


def torus(name, location, major_radius, minor_radius, mat, parent=None, rotation=(math.pi / 2, 0, 0), major_segments=48, minor_segments=10):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_radius,
        minor_radius=minor_radius,
        major_segments=major_segments,
        minor_segments=minor_segments,
        location=location,
        rotation=rotation,
    )
    obj = bpy.context.object
    obj.name = name
    finish_mesh(obj, mat, bevel=0)
    return attach(obj, parent) if parent else obj


def rod_between(name, start, end, radius, mat, parent=None, vertices=16):
    start, end = Vector(start), Vector(end)
    direction = end - start
    midpoint = (start + end) / 2
    obj = cylinder(name, midpoint, radius, direction.length, mat, vertices=vertices, bevel=radius * 0.2)
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    bpy.context.view_layer.objects.active = obj
    if parent:
        attach(obj, parent)
    return obj


def make_receipt(name, parent, paper, ink):
    width, rows = 1.55, 14
    vertices, faces = [], []
    for row in range(rows + 1):
        t = row / rows
        z = 1.72 + t * 2.3
        y = -0.04 - 0.24 * t + math.sin(t * math.pi) * 0.12
        vertices.extend([(-width / 2, y, z), (width / 2, y, z)])
    for row in range(rows):
        a = row * 2
        faces.append((a, a + 1, a + 3, a + 2))
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(paper)
    obj = bpy.data.objects.new(name, mesh)
    obj.location.x = 5.25
    bpy.context.collection.objects.link(obj)
    solidify = obj.modifiers.new("paper_thickness", "SOLIDIFY")
    solidify.thickness = 0.018
    attach(obj, parent)
    for index, z in enumerate((2.35, 2.62, 2.88, 3.14)):
        box(f"receipt_line_{index + 1:02d}", (5.25 - (0.1 if index else 0.25), -0.16, z),
            (1.0 if index else 0.72, 0.018, 0.035), ink, parent, bevel=0.006)
    return obj


def create_scene():
    reset_scene()

    graphite = material("M_Graphite_BeadBlast", (0.055, 0.06, 0.052), 0.72, 0.38)
    graphite_mid = material("M_Graphite_Mid", (0.15, 0.16, 0.145), 0.64, 0.43)
    aluminum = material("M_Satin_Aluminum", (0.48, 0.47, 0.43), 0.82, 0.29)
    copper = material("M_Oxidized_Copper", (0.38, 0.12, 0.055), 0.78, 0.31)
    copper_edge = material("M_Copper_CutEdge", (0.68, 0.27, 0.09), 0.86, 0.22)
    enamel = material("M_Review_Blue", (0.025, 0.18, 0.27), 0.38, 0.3)
    paper = material("M_Receipt_Paper", (0.82, 0.76, 0.64), 0.02, 0.9)
    rubber = material("M_Rubber", (0.018, 0.02, 0.018), 0.05, 0.72)

    machine = empty("master_clock")
    # The authored front silhouette is approximately 7:3 after this deliberate
    # vertical lift; keeping it at the root preserves every child assembly pivot.
    machine.scale = (1.0, 1.0, 1.42)
    machine["asset_version"] = "1.0.0"
    machine["motion_driver"] = "R3F scroll timeline"
    chassis = empty("chassis")
    chassis.parent = machine
    box("chassis_lower", (0, 0, 0.28), (13.6, 3.25, 0.52), graphite, chassis, bevel=0.13)
    box("chassis_upper", (-0.35, 0, 0.66), (12.5, 2.65, 0.32), graphite_mid, chassis, bevel=0.08)
    for x in (-5.7, -1.9, 1.9, 5.7):
        for y in (-1.22, 1.22):
            cylinder(f"foot_{x}_{y}", (x, y, 0.02), 0.18, 0.32, rubber, chassis, vertices=20)

    flywheel = empty("flywheel", (-4.9, 0, 2.35)); flywheel.parent = machine
    torus("flywheel_rim", (-4.9, 0, 2.35), 1.38, 0.16, graphite_mid, flywheel)
    torus("flywheel_copper_band", (-4.9, -0.18, 2.35), 1.16, 0.055, copper_edge, flywheel)
    cylinder("flywheel_hub", (-4.9, 0, 2.35), 0.34, 0.72, copper, flywheel, rotation=(math.pi / 2, 0, 0), vertices=36)
    for index in range(8):
        angle = index * math.pi / 4
        end = (-4.9 + math.cos(angle) * 1.18, 0, 2.35 + math.sin(angle) * 1.18)
        rod_between(f"flywheel_spoke_{index + 1:02d}", (-4.9, 0, 2.35), end, 0.065, aluminum, flywheel, 12)
    box("flywheel_bearing_left", (-4.9, -0.52, 0.98), (1.1, 0.5, 0.64), graphite, flywheel, bevel=0.09)
    box("flywheel_bearing_right", (-4.9, 0.52, 0.98), (1.1, 0.5, 0.64), graphite, flywheel, bevel=0.09)

    escapement = empty("escapement", (-3.55, -0.22, 1.45)); escapement.parent = machine
    cylinder("escapement_cam", (-3.55, -0.22, 1.45), 0.42, 0.24, copper_edge, escapement, rotation=(math.pi / 2, 0, 0), vertices=24)
    box("escapement_pallet", (-3.16, -0.25, 1.78), (0.75, 0.18, 0.16), aluminum, escapement, bevel=0.03, rotation=(0, -0.42, 0))
    rod_between("escapement_link", (-3.45, -0.2, 1.35), (-2.72, -0.2, 0.94), 0.06, copper, escapement)

    datum = empty("datum_rail", (0, 0, 0.95)); datum.parent = machine
    box("datum_rail_main", (0, -0.48, 0.95), (11.7, 0.16, 0.14), copper, datum, bevel=0.04)
    for index, x in enumerate((-4.05, -2.65, -1.2, 0.3, 1.85, 3.35, 4.65)):
        cylinder(f"datum_collar_{index + 1:02d}", (x, -0.48, 0.95), 0.2, 0.25, copper_edge, datum,
                 rotation=(math.pi / 2, 0, 0), vertices=20)

    core_shell = empty("core_shell", (-1.95, 0, 1.45)); core_shell.parent = machine
    box("core_shell_floor", (-1.95, 0, 0.94), (2.65, 2.16, 0.2), graphite, core_shell, bevel=0.08)
    for y in (-1.02, 1.02):
        box(f"core_shell_wall_{y}", (-1.95, y, 1.58), (2.65, 0.18, 1.35), graphite_mid, core_shell, bevel=0.06)
    box("core_shell_bridge", (-1.95, 0, 2.25), (2.65, 2.16, 0.2), graphite, core_shell, bevel=0.06)
    for index, x in enumerate((-2.72, -2.22, -1.72, -1.22), 1):
        slice_root = empty(f"core_slices_{index:02d}", (x, 0, 1.56)); slice_root.parent = machine
        box(f"core_slice_plate_{index:02d}", (x, 0, 1.55), (0.2, 1.78, 1.08), aluminum, slice_root, bevel=0.035)
        for fin in range(5):
            z = 1.12 + fin * 0.22
            box(f"core_slice_{index:02d}_fin_{fin + 1:02d}", (x, 0, z), (0.32, 2.0, 0.06), graphite_mid, slice_root, bevel=0.018)

    for letter, x in (("A", 0.35), ("B", 1.9)):
        yoke = empty(f"yoke_{letter}", (x, 0, 1.8)); yoke.parent = machine
        box(f"yoke_{letter}_left", (x, -0.94, 1.82), (0.26, 0.34, 2.45), aluminum, yoke, bevel=0.06)
        box(f"yoke_{letter}_right", (x, 0.94, 1.82), (0.26, 0.34, 2.45), aluminum, yoke, bevel=0.06)
        box(f"yoke_{letter}_crown", (x, 0, 3.0), (0.26, 2.2, 0.28), graphite_mid, yoke, bevel=0.06)
        relay = empty(f"relay_{letter}", (x, 0, 1.85)); relay.parent = machine
        cylinder(f"relay_{letter}_body", (x, 0, 1.85), 0.48, 0.72, copper, relay,
                 rotation=(math.pi / 2, 0, 0), vertices=32)
        box(f"relay_{letter}_shutter", (x, -0.42, 1.85), (0.72, 0.11, 0.72), graphite, relay, bevel=0.05)

    for index, x in enumerate((2.9, 3.45, 4.0, 4.55, 5.1), 1):
        rib = empty(f"service_ribs_{index:02d}", (x, 0, 1.72)); rib.parent = machine
        height = 2.55 - index * 0.13
        depth = 2.35 - index * 0.12
        box(f"service_rib_{index:02d}_left", (x, -depth / 2, 1.72), (0.14, 0.18, height), aluminum, rib, bevel=0.035)
        box(f"service_rib_{index:02d}_right", (x, depth / 2, 1.72), (0.14, 0.18, height), aluminum, rib, bevel=0.035)
        box(f"service_rib_{index:02d}_top", (x, 0, 1.72 + height / 2), (0.14, depth, 0.18), graphite_mid, rib, bevel=0.035)

    service_blocks = empty("service_blocks", (3.8, 0, 1.35)); service_blocks.parent = machine
    for index, (x, y, z, color) in enumerate(((3.15, -0.48, 1.35, copper), (3.65, 0.42, 1.58, graphite_mid),
                                               (4.12, -0.34, 1.25, enamel), (4.62, 0.35, 1.45, graphite)), 1):
        box(f"service_block_{index:02d}", (x, y, z), (0.34, 0.72, 0.72), color, service_blocks, bevel=0.05)

    printer = empty("printer", (5.45, 0, 1.2)); printer.parent = machine
    box("printer_body", (5.45, 0, 1.15), (2.0, 2.38, 1.34), graphite, printer, bevel=0.16)
    printer_lid = empty("printer_lid", (5.45, 0.88, 1.82)); printer_lid.parent = machine
    box("printer_lid_shell", (5.45, 0, 1.84), (1.76, 2.08, 0.42), graphite_mid, printer_lid, bevel=0.1,
        rotation=(0, -0.08, 0))
    box("printer_slot", (5.45, -1.07, 1.93), (1.45, 0.08, 0.14), copper, printer_lid, bevel=0.025)
    receipt = empty("receipt", (5.25, 0, 1.72)); receipt.parent = machine
    make_receipt("receipt_sheet", receipt, paper, graphite_mid)

    review = empty("review_lever", (5.82, 1.35, 0.95)); review.parent = machine
    cylinder("review_lever_pivot", (5.82, 1.35, 0.95), 0.24, 0.32, enamel, review,
             rotation=(math.pi / 2, 0, 0), vertices=24)
    box("review_lever_arm", (5.05, 1.35, 1.3), (1.55, 0.22, 0.2), enamel, review, bevel=0.07,
        rotation=(0, -0.38, 0))
    box("review_lever_key", (4.35, 1.35, 1.62), (0.5, 0.48, 0.26), paper, review, bevel=0.08)

    fasteners = empty("fasteners"); fasteners.parent = machine
    positions = []
    for x in (-5.9, -4.0, -2.1, -0.2, 1.7, 3.6, 5.5):
        positions.extend(((x, -1.26, 0.7), (x, 1.26, 0.7)))
    for index, position in enumerate(positions, 1):
        cylinder(f"fastener_{index:02d}", position, 0.075, 0.05, aluminum, fasteners, vertices=12, bevel=0.01)

    return machine


def export_scene():
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE_BLEND))
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT),
        export_format="GLB",
        export_apply=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_yup=True,
    )
    triangles = sum(len(obj.data.loop_triangles) if obj.type == "MESH" else 0 for obj in bpy.context.scene.objects)
    print(f"MASTER_CLOCK_OUTPUT={OUTPUT}")
    print(f"MASTER_CLOCK_OBJECTS={len(bpy.context.scene.objects)}")
    print(f"MASTER_CLOCK_TRIANGLES_SOURCE={triangles}")


if __name__ == "__main__":
    create_scene()
    export_scene()
