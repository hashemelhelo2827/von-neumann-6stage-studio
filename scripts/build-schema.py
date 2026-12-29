import re
import subprocess
import sys
from pathlib import Path

VHDL_REPO = Path(
    r"C:\Users\hashe\.gemini\antigravity\worktrees\6-stage-pipelined-VonNeumann-processor\processor_interactive_demo_web"
)
OUT_PATH = Path(__file__).resolve().parent.parent / "public" / "schema.drawio.svg"
SCHEMA_MAP_PATH = Path(__file__).resolve().parent.parent / "src" / "core" / "schemaMap.ts"

VIEWBOX = (950, 90, 3770, 2020)

# Closed notched polygons for ALU and both Adders (matching original Draw.io coordinates).
NOTCHED_SHAPES = {
    "FqD44dLSRwrR0PAQZ-z5-37": {
        "name": "ALU",
        "path": "M 2606 1159.88 L 2679 1189.88 L 2679 1279.88 L 2606 1309.88 L 2606 1252.53 L 2619.85 1234.88 L 2606 1217.23 Z",
        "label_x": 2648,
        "label_y": 1235,
        "font_size": 16,
        "remove_children": {
            "FqD44dLSRwrR0PAQZ-z5-38",
            "FqD44dLSRwrR0PAQZ-z5-39",
            "FqD44dLSRwrR0PAQZ-z5-40",
            "FqD44dLSRwrR0PAQZ-z5-41",
            "FqD44dLSRwrR0PAQZ-z5-42",
            "FqD44dLSRwrR0PAQZ-z5-43",
            "FqD44dLSRwrR0PAQZ-z5-44",
            "FqD44dLSRwrR0PAQZ-z5-45",
        },
    },
    "FqD44dLSRwrR0PAQZ-z5-143": {
        "name": "ADD",
        "path": "M 3162.22 1201.38 L 3214.69 1218.98 L 3214.69 1271.8 L 3162.22 1289.4 L 3162.22 1255.75 L 3172.17 1245.39 L 3162.22 1235.03 Z",
        "label_x": 3193,
        "label_y": 1245.4,
        "font_size": 13,
        "remove_children": {
            "FqD44dLSRwrR0PAQZ-z5-144",
            "FqD44dLSRwrR0PAQZ-z5-145",
            "FqD44dLSRwrR0PAQZ-z5-146",
            "FqD44dLSRwrR0PAQZ-z5-147",
            "FqD44dLSRwrR0PAQZ-z5-148",
            "FqD44dLSRwrR0PAQZ-z5-149",
            "FqD44dLSRwrR0PAQZ-z5-150",
        },
    },
    "FqD44dLSRwrR0PAQZ-z5-599": {
        "name": "ADD",
        "path": "M 3079 1142.32 L 3110.2 1153.32 L 3110.2 1186.34 L 3079 1197.34 L 3079 1176.3 L 3084.92 1169.83 L 3079 1163.36 Z",
        "label_x": 3097,
        "label_y": 1169.8,
        "font_size": 9,
        "remove_children": {
            "FqD44dLSRwrR0PAQZ-z5-600",
            "FqD44dLSRwrR0PAQZ-z5-601",
            "FqD44dLSRwrR0PAQZ-z5-602",
            "FqD44dLSRwrR0PAQZ-z5-603",
            "FqD44dLSRwrR0PAQZ-z5-604",
            "FqD44dLSRwrR0PAQZ-z5-605",
            "FqD44dLSRwrR0PAQZ-z5-606",
            "FqD44dLSRwrR0PAQZ-z5-607",
        },
    },
}

# Exact clean trapezoid geometry & port labels for all 17 MUXes.
# For each MUX: (group_id, box(x, y, w, h), path_d, ports[(label, y)], remove_child_ids)
MUX_SPECS = [
    ("47",  (1219.0, 1136.83, 45.0, 90.0),  "M 1219 1136.83 L 1264 1161.83 L 1264 1201.83 L 1219 1226.83 Z", [("0", 1160), ("1", 1203)], {"48","49","50"}),
    ("132", (4481.0, 1196.89, 45.0, 90.0),  "M 4481 1196.89 L 4526 1221.89 L 4526 1261.89 L 4481 1286.89 Z", [("0", 1220), ("1", 1263)], {"133","134","135"}),
    ("173", (3051.47, 655.0, 60.0, 140.0),  "M 3051.47 655 L 3111.47 699.21 L 3111.47 758.16 L 3051.47 795 Z", [("0", 679), ("1", 709), ("2", 739), ("3", 769)], {"174","175","176","177","178","179","180","181","182"}),
    ("190", (2159.0, 1788.0, 40.0, 87.0),   "M 2159 1788 L 2199 1812.17 L 2199 1850.83 L 2159 1875 Z", [("0", 1812), ("1", 1851)], {"191","192","193"}),
    ("260", (2319.0, 1795.0, 40.0, 87.0),   "M 2319 1795 L 2359 1819.17 L 2359 1857.83 L 2319 1882 Z", [("0", 1819), ("1", 1858)], {"261","262","263"}),
    ("304", (2414.0, 1127.74, 40.0, 90.0),  "M 2414 1127.74 L 2454 1152.19 L 2454 1191.31 L 2414 1215.76 Z", [("0", 1147), ("1", 1164), ("2", 1181), ("3", 1198)], {"305","306","307","308","309"}),
    ("344", (3391.0, 1110.95, 40.0, 90.0),  "M 3391 1110.95 L 3431 1135.4 L 3431 1174.52 L 3391 1198.97 Z", [("0", 1131), ("1", 1156), ("2", 1181)], {"345","346","347","348"}),
    ("355", (3455.0, 1260.09, 40.0, 90.0),  "M 3455 1260.09 L 3495 1284.54 L 3495 1323.66 L 3455 1348.11 Z", [("0", 1280), ("1", 1304), ("2", 1328)], {"356","357","358","359","360"}),
    ("377", (2455.0, 1430.0, 29.0, 65.0),   "M 2455 1430 L 2484 1448.06 L 2484 1476.94 L 2455 1495 Z", [("0", 1448), ("1", 1477)], {"378","379","380"}),
    ("391", (2859.0, 1215.49, 29.0, 65.0),  "M 2859 1215.49 L 2888 1233.55 L 2888 1262.43 L 2859 1280.49 Z", [("0", 1234), ("1", 1262)], {"392","393","394"}),
    ("478", (2428.78, 1257.61, 40.0, 90.0), "M 2428.78 1257.61 L 2468.78 1282.06 L 2468.78 1321.18 L 2428.78 1345.63 Z", [("0", 1277), ("1", 1294), ("2", 1311), ("3", 1328)], {"479","480","481","482","483"}),
    ("489", (2518.0, 1260.15, 29.0, 65.0),  "M 2518 1260.15 L 2547 1278.21 L 2547 1307.09 L 2518 1325.15 Z", [("0", 1278), ("1", 1307)], {"490","491","492"}),
    ("513", (2730.0, 669.0, 29.0, 65.0),    "M 2730 669 L 2759 687.06 L 2759 715.94 L 2730 734 Z", [("1", 687), ("0", 716)], {"514","515","516"}),
    ("568", (1117.0, 1109.0, 45.0, 90.0),   "M 1117 1109 L 1162 1134 L 1162 1174 L 1117 1199 Z", [("0", 1132), ("1", 1175)], {"569","570","571"}),
    ("572", (994.0, 1077.0, 45.0, 90.0),    "M 994 1077 L 1039 1102 L 1039 1142 L 994 1167 Z", [("0", 1100), ("1", 1143)], {"573","574","575"}),
    ("579", (3269.0, 1939.0, 45.0, 90.0),   "M 3269 1939 L 3314 1964 L 3314 2004 L 3269 2029 Z", [("0", 1962), ("1", 2005)], {"580","581","582"}),
    ("608", (3027.97, 1127.57, 25.77, 50.4), "M 3027.97 1127.57 L 3053.74 1141.26 L 3053.74 1163.17 L 3027.97 1176.86 Z", [("0", 1139), ("1", 1153), ("2", 1167)], {"609","610","611","612"}),
]

# Cross-boundary FSM wire to remove explicitly.
EXTRA_REMOVE_IDS = {"FqD44dLSRwrR0PAQZ-z5-716"}


def find_g_end(svg: str, pos: int) -> int:
    depth = 0
    i = pos
    n = len(svg)
    while i < n:
        lt = svg.find("<", i)
        if lt == -1:
            return n
        if svg.startswith("<g", lt) and lt + 2 < n and svg[lt + 2] in " >/\n\t":
            gt = svg.find(">", lt)
            if gt == -1:
                return n
            if svg[gt - 1] != "/":
                depth += 1
            elif depth == 0:
                return gt + 1
            i = gt + 1
        elif svg.startswith("</g>", lt):
            depth -= 1
            i = lt + 4
            if depth == 0:
                return i
        else:
            i = lt + 1
    return n


def remove_cell_blocks(svg: str, cell_ids: set[str]) -> str:
    if not cell_ids:
        return svg
    spans = []
    for cid in cell_ids:
        needle = f'<g data-cell-id="{cid}">'
        pos = svg.find(needle)
        if pos != -1:
            spans.append((pos, find_g_end(svg, pos)))
    if not spans:
        return svg
    spans.sort()
    # Merge overlapping spans so nested removals never double-slice.
    merged = [spans[0]]
    for start, end in spans[1:]:
        prev_start, prev_end = merged[-1]
        if start <= prev_end:
            merged[-1] = (prev_start, max(prev_end, end))
        else:
            merged.append((start, end))
    out = []
    cursor = 0
    for start, end in merged:
        out.append(svg[cursor:start])
        cursor = end
    out.append(svg[cursor:])
    return "".join(out)


def find_left_fsm_cells(svg: str) -> set[str]:
    to_remove = set(EXTRA_REMOVE_IDS)
    for m in re.finditer(r'<g data-cell-id="([^"]+)">', svg):
        cid = m.group(1)
        if cid in ("0", "1") or cid in to_remove:
            continue
        pos = m.start()
        end = find_g_end(svg, pos)
        blk = svg[pos:end]
        # Skip large parent containers that wrap datapath cells.
        child_ids = re.findall(r'<g data-cell-id="([^"]+)">', blk)
        if len(child_ids) > 15:
            continue
        xs = [float(x) for x in re.findall(r'\bx="([0-9.\-]+)"', blk)]
        xs += [float(x) for x in re.findall(r'\bcx="([0-9.\-]+)"', blk)]
        xs += [float(x) for x in re.findall(r'[MLQ]\s*([0-9.\-]+)\s+[0-9.\-]+', blk)]
        if xs and max(xs) < 960:
            to_remove.add(cid)
    return to_remove


def replace_group_inner(svg: str, group_id: str, remove_children: set[str], new_inner_svg: str) -> str:
    needle = f'<g data-cell-id="{group_id}">'
    pos = svg.find(needle)
    if pos == -1:
        raise RuntimeError(f"Missing group cell {group_id}")
    end = find_g_end(svg, pos)
    blk = svg[pos:end]

    # Strip the group's own first <g ...>...</g> wrapper (outer colored rect + optional empty label <g>).
    open_end = len(needle)
    rest = blk[open_end:-4]  # inside <g data-cell-id="...">...</g>

    # Remove the group's direct children that belong to old rectangle/border/label chrome.
    rest_clean = remove_cell_blocks(rest, remove_children)

    # Remove the group's own leading non-cell <g> wrapper(s) (outer rect & empty text).
    while rest_clean.startswith("<g>") or rest_clean.startswith("<g "):
        if rest_clean.startswith('<g data-cell-id="'):
            break
        g_end = find_g_end(rest_clean, 0)
        rest_clean = rest_clean[g_end:]

    rebuilt = f'{needle}{new_inner_svg}{rest_clean}</g>'
    return svg[:pos] + rebuilt + svg[end:]


def build_notched_svg(spec: dict) -> str:
    return (
        f'<g><path class="sch-shape" d="{spec["path"]}" pointer-events="all"/></g>'
        f'<g><text class="sch-unit-label" x="{spec["label_x"]}" y="{spec["label_y"]}" '
        f'text-anchor="middle" dominant-baseline="central" '
        f'font-size="{spec["font_size"]}px" font-family="IBM Plex Sans, system-ui, sans-serif" '
        f'font-weight="700">{spec["name"]}</text></g>'
    )


def build_mux_svg(box, path_d: str, ports: list[tuple[str, float]]) -> str:
    x, y, w, h = box
    if w >= 55:
        mux_fs, port_fs, port_x, mux_x = 11, 10, x + 9, x + w * 0.60
    elif w >= 44:
        mux_fs, port_fs, port_x, mux_x = 9, 10, x + 8, x + w * 0.60
    elif w >= 38:
        mux_fs, port_fs, port_x, mux_x = 8, 9, x + 7, x + w * 0.61
    elif w >= 28:
        mux_fs, port_fs, port_x, mux_x = 7, 8, x + 6, x + w * 0.62
    else:
        mux_fs, port_fs, port_x, mux_x = 6, 7, x + 5, x + w * 0.63

    parts = [f'<g><path class="sch-shape" d="{path_d}" pointer-events="all"/></g>']
    parts.append(
        f'<g><text class="sch-mux-label" x="{mux_x:.1f}" y="{y + h / 2:.1f}" '
        f'text-anchor="middle" dominant-baseline="central" '
        f'font-size="{mux_fs}px" font-family="IBM Plex Sans, system-ui, sans-serif" '
        f'font-weight="600">MUX</text></g>'
    )
    for label, py in ports:
        parts.append(
            f'<g><text class="sch-mux-port" x="{port_x:.1f}" y="{py:.1f}" '
            f'text-anchor="middle" dominant-baseline="central" '
            f'font-size="{port_fs}px" font-family="JetBrains Mono, ui-monospace, monospace" '
            f'font-weight="600">{label}</text></g>'
        )
    return "".join(parts)


def add_class_to_tag(tag: str, cls: str) -> str:
    m = re.search(r'\bclass="([^"]*)"', tag)
    if m:
        existing = m.group(1).split()
        if cls in existing:
            return tag
        return tag[:m.start(1)] + " ".join(existing + [cls]) + tag[m.end(1):]
    if tag.endswith("/>"):
        return tag[:-2] + f' class="{cls}"/>'
    return tag[:-1] + f' class="{cls}">'


def classify_primitives(svg: str) -> str:
    def _sub_rect(m):
        tag = m.group(0)
        if 'class="' in tag:
            return tag
        fm = re.search(r'\bfill="([^"]+)"', tag)
        fill = fm.group(1).lower() if fm else "none"
        return add_class_to_tag(tag, "sch-hitbox" if fill == "none" else "sch-shape")

    def _sub_ellipse(m):
        tag = m.group(0)
        if 'class="' in tag:
            return tag
        sm = re.search(r'\bstroke="([^"]+)"', tag)
        stroke = sm.group(1).lower() if sm else "none"
        return add_class_to_tag(tag, "sch-dot" if stroke == "none" else "sch-shape")

    def _sub_path(m):
        tag = m.group(0)
        if 'class="' in tag:
            return tag
        if 'clip-rule="evenodd"' in tag:
            return tag
        pm = re.search(r'\bpointer-events="([^"]+)"', tag)
        if not pm:
            return tag
        pe = pm.group(1)
        if pe == "stroke":
            return add_class_to_tag(tag, "sch-wire")
        fm = re.search(r'\bfill="([^"]+)"', tag)
        sm = re.search(r'\bstroke="([^"]+)"', tag)
        fill = fm.group(1).lower() if fm else "none"
        stroke = sm.group(1).lower() if sm else "none"
        if fill == "none":
            return add_class_to_tag(tag, "sch-detail")
        if fill == stroke:
            return add_class_to_tag(tag, "sch-arrow")
        return add_class_to_tag(tag, "sch-shape")

    # Classify only outside <defs>...</defs> so clipPath elements remain untouched.
    defs_end = svg.find("</defs>")
    if defs_end != -1:
        head = svg[:defs_end + 7]
        body = svg[defs_end + 7:]
    else:
        head = ""
        body = svg

    body = re.sub(r"<rect\b[^>]*>", _sub_rect, body)
    body = re.sub(r"<ellipse\b[^>]*>", _sub_ellipse, body)
    body = re.sub(r"<path\b[^>]*>", _sub_path, body)
    return head + body


def main() -> int:
    raw = subprocess.check_output(
        ["git", "show", "805fa9cc:Schema/schema.drawio.svg"],
        cwd=str(VHDL_REPO),
    ).decode("utf-8")

    # 1. Replace ALU and both Adders with closed notched polygon shapes + crisp SVG labels.
    svg = raw
    for gid, spec in NOTCHED_SHAPES.items():
        svg = replace_group_inner(svg, gid, spec["remove_children"], build_notched_svg(spec))

    # 2. Replace all 17 MUX outer blue boxes with clean trapezoid shapes + crisp SVG labels/ports.
    for num, box, path_d, ports, rem in MUX_SPECS:
        gid = f"FqD44dLSRwrR0PAQZ-z5-{num}"
        full_rem = {f"FqD44dLSRwrR0PAQZ-z5-{r}" for r in rem}
        svg = replace_group_inner(svg, gid, full_rem, build_mux_svg(box, path_d, ports))

    # 3. Strip ONLY true left-side FSM / SP-inset cells (max(x) < 960 + wire 716).
    fsm_ids = find_left_fsm_cells(svg)
    svg = remove_cell_blocks(svg, fsm_ids)

    # 4. Crop outer <svg> viewBox cleanly to the datapath.
    vx, vy, vw, vh = VIEWBOX
    svg = re.sub(
        r'(<svg\b[^>]*?)width="[^"]*"',
        rf'\1width="{vw}"',
        svg,
        count=1,
    )
    svg = re.sub(
        r'(<svg\b[^>]*?)height="[^"]*"',
        rf'\1height="{vh}"',
        svg,
        count=1,
    )
    svg = re.sub(
        r'(<svg\b[^>]*?)viewBox="[^"]*"',
        rf'\1viewBox="{vx} {vy} {vw} {vh}"',
        svg,
        count=1,
    )

    # 5. Classify every remaining visible primitive with explicit semantic CSS classes.
    svg = classify_primitives(svg)

    # 6. Sanity assertions.
    assert "xhtml:" not in svg, "Found forbidden xhtml: namespace prefix!"
    assert not re.search(r"<div\b[^>]*/>", svg), "Found self-closing <div/> tag!"
    for required in ("FqD44dLSRwrR0PAQZ-z5-484", "FqD44dLSRwrR0PAQZ-z5-493"):
        assert f'data-cell-id="{required}"' in svg, f"Missing restored cell {required}"

    if SCHEMA_MAP_PATH.exists():
        smap = SCHEMA_MAP_PATH.read_text(encoding="utf-8")
        used_ids = sorted(set(re.findall(r"FqD44dLSRwrR0PAQZ-z5-\d+", smap)))
        missing = [uid for uid in used_ids if f'data-cell-id="{uid}"' not in svg]
        assert not missing, f"Missing schemaMap.ts cell IDs: {missing}"

    OUT_PATH.write_text(svg, encoding="utf-8")

    counts = {
        cls: len(re.findall(rf'\bclass="[^"]*\b{cls}\b[^"]*"', svg))
        for cls in ("sch-shape", "sch-hitbox", "sch-detail", "sch-dot", "sch-wire", "sch-arrow")
    }
    print(f"Wrote {OUT_PATH} ({len(svg):,} bytes)")
    print(f"Stripped {len(fsm_ids)} left-side FSM/inset cells")
    print("Primitive counts:", counts)
    return 0


if __name__ == "__main__":
    sys.exit(main())
