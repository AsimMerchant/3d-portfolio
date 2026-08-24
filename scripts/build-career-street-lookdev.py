"""Build the first authored Career Street look-development GLB.

Run with Blender 5.2+:
  blender --background --python scripts/build-career-street-lookdev.py
"""

from math import pi
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "models" / "career-street-lookdev.glb"


def material(name, color, metallic=0.0, roughness=0.65, emission=None):
    value = bpy.data.materials.new(name)
    value.diffuse_color = (*color, 1)
    value.use_nodes = True
    shader = value.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if emission:
        shader.inputs["Emission Color"].default_value = (*emission, 1)
        shader.inputs["Emission Strength"].default_value = 2.3
    return value


def blender_location(web_location):
    x, y, z = web_location
    return (x, -z, y)


def blender_dimensions(web_dimensions):
    x, y, z = web_dimensions
    return (x, z, y)


def box(name, location, dimensions, mat, bevel=0.08):
    bpy.ops.mesh.primitive_cube_add(location=blender_location(location))
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = blender_dimensions(dimensions)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new("Edge softening", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
    obj.data.materials.append(mat)
    return obj


def cylinder(name, location, radius, depth, mat, vertices=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=blender_location(location))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    bevel = obj.modifiers.new("Edge softening", "BEVEL")
    bevel.width = 0.05
    bevel.segments = 2
    return obj


def window_grid(prefix, x, z, width, height, rows, columns, facing, glass, frame):
    cell_w = width / columns
    cell_h = height / rows
    for row in range(rows):
        for column in range(columns):
            horizontal = (column - (columns - 1) / 2) * cell_w
            vertical = 1.3 + cell_h / 2 + row * cell_h
            if facing == "x":
                box(f"{prefix}_glass_{row}_{column}", (x, vertical, z + horizontal), (0.09, cell_h * 0.82, cell_w * 0.78), glass, 0.02)
                box(f"{prefix}_frame_v_{row}_{column}", (x - 0.06, vertical, z + horizontal - cell_w * 0.43), (0.13, cell_h, 0.08), frame, 0.015)
            else:
                box(f"{prefix}_glass_{row}_{column}", (x + horizontal, vertical, z), (cell_w * 0.78, cell_h * 0.82, 0.09), glass, 0.02)
                box(f"{prefix}_frame_v_{row}_{column}", (x + horizontal - cell_w * 0.43, vertical, z - 0.06), (0.08, cell_h, 0.13), frame, 0.015)


def workshop(stone, dark, glass, amber, ceramic, blue, pcb, silver):
    center_x, center_z = -11.4, -13.5
    width, depth, height = 12, 12, 9
    # Complete hollow shell with an open street entrance.
    box("workshop_far_wall", (-17.35, height / 2, center_z), (0.35, height, depth), stone, 0.12)
    box("workshop_north_wall", (center_x, height / 2, center_z - depth / 2), (width, height, 0.35), stone, 0.12)
    box("workshop_south_wall", (center_x, height / 2, center_z + depth / 2), (width, height, 0.35), stone, 0.12)
    box("workshop_floor", (center_x, 0.04, center_z), (width, 0.08, depth), dark, 0.02)
    box("workshop_roof", (center_x, height, center_z), (width, 0.3, depth), dark, 0.08)
    for z in (-18.2, -16.4, -10.6, -8.8):
        box(f"workshop_facade_column_{z}", (-5.48, 4.5, z), (0.34, 9, 0.28), dark, 0.04)
    box("workshop_door_header", (-5.48, 7.3, center_z), (0.34, 3.4, 2.8), stone, 0.08)
    # Four glazed bays frame a genuinely open central doorway. Keeping the
    # entrance clear also gives the third-person camera an unobstructed view.
    for row in range(2):
        for column, z in enumerate((-17.55, -15.65, -11.35, -9.45)):
            box(f"workshop_glass_{row}_{column}", (-5.43, 2.75 + row * 3.0, z), (0.09, 2.45, 1.55), glass, 0.02)
            box(f"workshop_frame_{row}_{column}", (-5.49, 2.75 + row * 3.0, z - 0.88), (0.13, 2.85, 0.08), dark, 0.015)

    # 01: Zynq / MPSoC boot lab — a readable board, serial terminal and cabling.
    box("boot_lab_bench", (-10.2, 0.82, -16.6), (4.1, 1.55, 1.45), dark, 0.12)
    box("boot_development_board", (-9.35, 1.64, -16.6), (2.05, 0.1, 1.02), pcb, 0.035)
    box("boot_zynq_package", (-9.4, 1.74, -16.58), (0.56, 0.12, 0.48), dark, 0.035)
    for index in range(7):
        box(f"boot_heatsink_fin_{index}", (-9.64 + index * 0.08, 1.88, -16.58), (0.035, 0.2, 0.42), silver, 0.012)
    for index, z in enumerate((-16.98, -16.78, -16.38, -16.18)):
        box(f"boot_connector_{index}", (-8.42, 1.75, z), (0.23, 0.2, 0.13), silver if index < 2 else ceramic, 0.025)
    for index in range(10):
        box(f"boot_gpio_pin_{index}", (-10.13 + index * 0.07, 1.76, -16.16), (0.025, 0.2, 0.025), silver, 0.005)
    box("boot_flash_memory", (-8.85, 1.73, -16.9), (0.32, 0.08, 0.2), dark, 0.02)
    box("boot_power_module", (-9.9, 1.73, -16.92), (0.34, 0.1, 0.22), ceramic, 0.025)

    # Upright serial console facing the player, with a stand and terminal lines.
    box("boot_terminal_body", (-10.95, 2.45, -17.12), (1.65, 1.35, 0.18), dark, 0.06)
    box("boot_terminal_screen", (-10.95, 2.45, -17.01), (1.38, 1.08, 0.045), blue, 0.015)
    for index, width in enumerate((1.02, 0.78, 1.12, 0.62, 0.9)):
        box(f"boot_terminal_line_{index}", (-11.3 + width / 2, 2.78 - index * 0.17, -16.975), (width, 0.035, 0.025), amber if index == 4 else ceramic, 0.006)
    box("boot_terminal_stem", (-10.95, 1.72, -17.12), (0.18, 0.32, 0.18), silver, 0.025)
    box("boot_terminal_foot", (-10.95, 1.58, -16.95), (0.62, 0.08, 0.62), silver, 0.025)

    # The visible UART cable takes an orthogonal route from board to console.
    box("boot_uart_cable_a", (-10.35, 1.72, -16.95), (0.85, 0.035, 0.035), amber, 0.012)
    box("boot_uart_cable_b", (-10.76, 1.9, -16.95), (0.035, 0.38, 0.035), amber, 0.012)
    box("boot_uart_cable_c", (-11.12, 2.08, -16.95), (0.72, 0.035, 0.035), amber, 0.012)

    # 02: physical peripheral bench with three instrument channels.
    box("peripheral_bench", (-10.1, 0.82, -10.25), (4.3, 1.55, 1.5), dark, 0.12)
    for index, color in enumerate((amber, ceramic, blue)):
        box(f"peripheral_module_{index}", (-11.25 + index * 1.15, 1.72, -10.25), (0.75, 0.18, 0.8), color, 0.04)
        box(f"peripheral_trace_{index}", (-11.25 + index * 1.15, 1.82, -9.65), (0.06, 0.05, 0.45), amber, 0.015)

    # 03: PMU / controllable power-domain wall.
    box("pmu_wall", (-16.95, 3.3, -10.4), (0.18, 4.8, 4.6), blue, 0.04)
    for row in range(3):
        for column in range(3):
            box(f"power_domain_{row}_{column}", (-16.78, 2.1 + row * 1.05, -11.7 + column * 1.25), (0.18, 0.62, 0.78), amber if (row + column) % 3 == 0 else ceramic, 0.05)

    # 04: bounded producer/consumer queue.
    box("rtos_table", (-14.25, 0.82, -14.0), (2.25, 1.55, 3.6), dark, 0.12)
    for index in range(6):
        cylinder(f"queue_slot_{index}", (-14.25, 1.75, -15.25 + index * 0.5), 0.16, 0.12, amber if index < 4 else ceramic, 16).rotation_euler.x = pi / 2

    # 05: automation rack and builder workstation.
    box("automation_rack", (-16.35, 2.35, -17.65), (1.25, 4.7, 1.5), dark, 0.1)
    for index in range(7):
        box(f"automation_server_{index}", (-15.68, 0.75 + index * 0.52, -17.65), (0.08, 0.3, 1.1), blue if index % 3 else amber, 0.02)
    box("automation_desk", (-14.0, 0.78, -17.6), (2.4, 1.45, 1.25), dark, 0.1)

    # Roof trusses and warm practical lights make the hall read as architecture.
    for z in (-18, -15, -12, -9):
        box(f"workshop_truss_{z}", (center_x, 7.5, z), (11.3, 0.18, 0.18), dark, 0.03)
        box(f"workshop_light_{z}", (center_x, 7.25, z), (5.6, 0.05, 0.08), amber, 0.015)


def siemens(stone, dark, glass, amber):
    box("siemens_body", (11.0, 5.8, -25), (11, 11.6, 14), stone, 0.25)
    box("siemens_cornice", (11.0, 11.35, -25), (11.6, 0.55, 14.6), dark, 0.1)
    for z in (-29.2, -25, -20.8):
        box(f"siemens_window_{z}", (5.43, 5.4, z), (0.12, 5.8, 2.25), glass, 0.05)
        box(f"siemens_window_head_{z}", (5.37, 8.5, z), (0.22, 0.35, 2.7), amber, 0.05)


def landis_tower(stone, dark, glass, copper, amber):
    box("landis_base", (-10.4, 4.5, -38), (10, 9, 12.5), stone, 0.22)
    cylinder("landis_tower", (-12.3, 11.2, -38), 3.15, 13.5, stone, 28)
    cylinder("landis_glass_crown", (-12.3, 17.8, -38), 3.35, 2.2, glass, 28)
    cylinder("landis_roof", (-12.3, 19.15, -38), 3.65, 0.5, dark, 28)
    cylinder("landis_clock", (-9.08, 12.4, -38), 1.15, 0.12, amber, 32).rotation_euler.y = pi / 2
    for offset in (-0.75, 0, 0.75):
        cylinder(f"landis_antenna_{offset}", (-12.3 + offset, 22, -38), 0.07, 5.2 - abs(offset), copper, 12)


def altimetrik(stone, dark, glass, ceramic):
    box("altimetrik_body", (10.0, 4.0, -48), (9, 8, 11), stone, 0.2)
    box("altimetrik_shifted_bay", (9.3, 7.3, -49.1), (6.8, 3.2, 8.2), ceramic, 0.18)
    window_grid("altimetrik", 5.43, -48, 8, 4.8, 2, 4, "x", glass, dark)


def bounteous(stone, dark, glass, amber):
    box("bounteous_core", (-11.9, 5.4, -58), (13, 10.8, 14), stone, 0.22)
    for level in range(3):
        box(f"bounteous_glass_{level}", (-5.34, 2.05 + level * 3.05, -58), (0.13, 2.45, 11.4), glass, 0.04)
        box(f"bounteous_slab_{level}", (-5.65, 3.42 + level * 3.05, -58), (0.7, 0.28, 13.2), dark, 0.05)
    for z in (-62.7, -59.6, -56.5, -53.4):
        box(f"bounteous_mullion_{z}", (-5.24, 5.4, z), (0.16, 10.2, 0.14), dark, 0.025)
    box("bounteous_warm_hall", (-6.0, 2.2, -58), (0.18, 3.3, 8.6), amber, 0.04)


def street(stone, dark, ceramic, amber):
    box("street_bed", (0, -0.14, -32), (12.5, 0.28, 78), dark, 0.04)
    box("street_walkway", (0, 0.02, -32), (7.7, 0.08, 78), stone, 0.025)
    for z in range(-68, 7, 2):
        box(f"paving_joint_{z}", (0, 0.07, z), (7.5, 0.025, 0.035), dark, 0.005)
    for x in (-3.72, 3.72):
        box(f"curb_{x}", (x, 0.15, -32), (0.18, 0.3, 78), ceramic, 0.03)
    for index, z in enumerate(range(-5, -66, -10)):
        for side in (-1, 1):
            x = side * 4.65
            cylinder(f"lamp_post_{index}_{side}", (x, 1.75, z), 0.06, 3.5, dark, 12)
            box(f"lamp_head_{index}_{side}", (x, 3.55, z), (0.3, 0.22, 0.3), amber, 0.04)


def garden(stone, grass, dark, water, amber):
    box("garden_ground", (0, -0.17, -89), (58, 0.3, 42), grass, 0.05)
    box("garden_axis", (0, 0.01, -87), (4.8, 0.07, 36), stone, 0.03)
    box("garden_water", (8.5, 0.02, -86), (8, 0.05, 19), water, 0.02)
    for index, (x, z) in enumerate(((-8, -78), (7, -80), (-12, -87), (13, -91), (-6, -98), (6, -103))):
        cylinder(f"garden_station_{index}", (x, 0.18, z), 1.65, 0.32, stone, 24)
        cylinder(f"garden_light_{index}", (x, 0.42, z), 0.28, 0.42, amber, 18)
    for index in range(28):
        x = -24 + (index % 14) * 3.7
        z = -77 - (index // 14) * 18 - ((index * 7) % 5)
        cylinder(f"tree_trunk_{index}", (x, 1.25, z), 0.18, 2.5, dark, 10)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.25 + (index % 4) * 0.15, location=blender_location((x, 3.2, z)))
        crown = bpy.context.object
        crown.name = f"tree_crown_{index}"
        crown.data.materials.append(grass)


def main():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    stone = material("Warm limestone", (0.39, 0.35, 0.29), roughness=0.82)
    dark = material("Charcoal metal", (0.055, 0.06, 0.055), metallic=0.72, roughness=0.36)
    glass = material("Warm glass", (0.12, 0.19, 0.19), metallic=0.15, roughness=0.2, emission=(0.28, 0.20, 0.11))
    amber = material("Signal amber", (0.62, 0.29, 0.055), metallic=0.28, roughness=0.4, emission=(0.72, 0.34, 0.07))
    ceramic = material("Bone ceramic", (0.72, 0.69, 0.61), roughness=0.68)
    blue = material("Instrument blue", (0.09, 0.25, 0.29), metallic=0.32, roughness=0.42, emission=(0.08, 0.23, 0.27))
    pcb = material("Development board green", (0.035, 0.22, 0.12), metallic=0.22, roughness=0.45)
    silver = material("Connector silver", (0.44, 0.48, 0.46), metallic=0.82, roughness=0.27)
    copper = material("Oxidized copper", (0.24, 0.31, 0.27), metallic=0.78, roughness=0.38)
    grass = material("Garden green", (0.17, 0.27, 0.13), roughness=0.96)
    water = material("Garden water", (0.12, 0.25, 0.27), metallic=0.1, roughness=0.18)

    street(stone, dark, ceramic, amber)
    workshop(stone, dark, glass, amber, ceramic, blue, pcb, silver)
    siemens(stone, dark, glass, amber)
    landis_tower(stone, dark, glass, copper, amber)
    altimetrik(stone, dark, glass, ceramic)
    bounteous(stone, dark, glass, amber)
    garden(stone, grass, dark, water, amber)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT),
        export_format="GLB",
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
    print(f"Exported {OUTPUT}")


main()
