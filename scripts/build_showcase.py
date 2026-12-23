"""Generate the desktop and mobile SVG walkthroughs from shared artwork."""
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parents[1] / "docs"


def rect(x, y, w, h, fill, radius=0, stroke="none"):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}"/>'


def text(x, y, value, size=12, fill="#29232b", weight=400, extra=""):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{weight}" {extra}>{escape(value)}</text>'


def drop(x, y, scale=1):
    return (f'<g transform="translate({x} {y}) scale({scale})">'
            '<path d="M20 3C15 10 8 17 8 25a12 12 0 0 0 24 0C32 17 25 10 20 3Z" fill="#c72b46"/>'
            '<path d="M18 16h4v5h5v4h-5v5h-4v-5h-5v-4h5z" fill="#fff"/></g>')


def frame(scene):
    labels = ["Overview", "Donor directory", "Recipient records", "Blood requests", "Appointments", "Donation centers", "Learn & eligibility"]
    active = [0, 1, 4][scene]
    s = [rect(0, 0, 500, 540, "#f7f5f2", 14, "#b8a4a7"),
         rect(1, 1, 498, 29, "#39252e", 12), rect(1, 16, 498, 14, "#39252e")]
    for i, color in enumerate(("#e78682", "#e9b46c", "#8db59a")):
        s.append(f'<circle cx="{15+i*13}" cy="15" r="3.5" fill="{color}"/>')
    s += [rect(153, 7, 193, 17, "#563a46", 5), text(249, 19, "localhost:8000", 9, "#f6d9df", 400, 'text-anchor="middle"'),
          rect(1, 30, 111, 509, "#ffffff"), drop(7, 39, .63),
          text(36, 54, "Life Savers", 12, "#29232b", 700), text(11, 83, "WORKSPACE", 8, "#81747a", 700)]
    for i, label in enumerate(labels):
        y = 111 + i*31 + (13 if i >= 5 else 0)
        if i == 5:
            s.append(text(11, y-6, "RESOURCES", 8, "#81747a", 700))
            y += 8
        if i == 6:
            y += 8
        if i == active:
            s.append(rect(6, y-16, 100, 25, "#fce9eb", 6))
        s.append(f'<circle cx="17" cy="{y-4}" r="4" fill="none" stroke="{("#a31e38" if i == active else "#82757b")}" stroke-width="1.3"/>')
        s.append(text(26, y, label, 9, "#a31e38" if i == active else "#61565d", 700 if i == active else 400))
    s += [rect(8, 480, 96, 42, "#f7f1ef", 7), text(15, 497, "Demo workspace", 9, "#55444c", 700),
          text(15, 511, "Sample data", 8, "#766870"), rect(112, 30, 386, 36, "#fff"),
          text(124, 52, "Workspace  /", 10, "#766870"), text(187, 52, labels[active], 10, "#29232b", 700)]
    if scene == 0:
        s += [rect(123, 78, 363, 145, "url(#hero)", 11),
              text(136, 97, "COMMUNITY DONOR NETWORK", 8, "#ffe0e4", 700),
              text(136, 127, "Every donation", 24, "#fff", 700), text(136, 151, "matters.", 24, "#fff", 700),
              text(136, 169, "Coordinate visits and requests.", 9, "#ffe0e4"),
              rect(136, 182, 85, 23, "#fff", 6), text(146, 197, "Explore donors", 9, "#9e1934", 700)]
        for r in (24, 36, 48, 60):
            s.append(f'<circle cx="434" cy="151" r="{r}" fill="none" stroke="#ffb6bd" opacity=".38"/>')
        s += [f'<g transform="translate(409 121) scale(1.25)"><path d="M20 0C12 15 0 24 0 37a20 20 0 0 0 40 0C40 24 28 15 20 0Z" fill="#ffb4b3"/>'
              '<path d="M6 35h8l4-8 5 15 4-7h8" fill="none" stroke="#af2141" stroke-width="2.5"/></g>',
              text(123, 248, "At a glance", 17, "#29232b", 700)]
        for i, (n, label) in enumerate(((3, "Open requests"), (3, "Scheduled visits"), (8, "Donors"), (4, "Centers"))):
            x = 123+i*92
            s += [rect(x, 260, 86, 65, "#fff", 7, "#e8e0df"), rect(x+7, 267, 17, 17, "#fce9eb", 5),
                  text(x+8, 300, str(n), 16, "#29232b", 700), text(x+8, 315, label, 8, "#6d626a")]
        s += [rect(123, 338, 363, 175, "#fff", 9, "#e8e0df"), text(135, 361, "Blood requests", 15, "#29232b", 700)]
        for i, (hospital, group) in enumerate((("City General Hospital", "O+"), ("Sunrise Medical Centre", "A+"), ("Parkside Hospital", "B+"))):
            y = 374+i*42
            s += [rect(135, y, 338, 1, "#eee7e5"), text(137, y+18, hospital, 11, "#29232b", 700),
                  rect(365, y+5, 30, 19, "#fce9eb", 6), text(372, y+18, group, 9, "#9e1934", 700),
                  text(420, y+18, "Open", 9, "#9a4a17", 700)]
    elif scene == 1:
        s += [text(124, 101, "Donor directory", 22, "#29232b", 700),
              text(124, 118, "Browse and filter registered donors.", 10, "#6d626a"),
              rect(123, 135, 363, 350, "#fff", 9, "#e8e0df"), rect(134, 148, 214, 28, "#fff", 6, "#ddd3d2"),
              text(143, 165, "Search name or city…", 10, "#766870"), rect(356, 148, 118, 28, "#fff", 6, "#ddd3d2"),
              text(365, 165, "All groups", 10, "#766870"), rect(124, 188, 361, 24, "#faf7f6"),
              text(135, 204, "DONOR", 8, "#766870", 700), text(280, 204, "CITY", 8, "#766870", 700), text(385, 204, "GROUP", 8, "#766870", 700)]
        for i, (name, city, group) in enumerate((("Aanya R.", "Chennai", "O+"), ("Arjun M.", "Chennai", "A+"), ("Meera S.", "Bengaluru", "B+"), ("Kabir D.", "Chennai", "AB+"), ("Diya K.", "Coimbatore", "O−"))):
            y = 214+i*48
            s += [rect(124, y, 361, 1, "#eee7e5"), text(135, y+23, name, 11, "#29232b", 700),
                  text(280, y+23, city, 10, "#61565d"), rect(382, y+9, 34, 20, "#fce9eb", 6),
                  text(389, y+23, group, 9, "#9e1934", 700)]
    else:
        s += [text(124, 101, "Appointments", 22, "#29232b", 700),
              text(124, 118, "Manage scheduled and completed visits.", 10, "#6d626a"),
              rect(123, 137, 363, 344, "#fff", 9, "#e8e0df"), rect(124, 138, 361, 26, "#faf7f6"),
              text(135, 155, "DONOR / CENTER", 8, "#766870", 700), text(375, 155, "STATUS", 8, "#766870", 700)]
        for i, (name, center, status) in enumerate((("Aanya R.", "Central Donation Centre", "Scheduled"), ("Meera S.", "Greenfield Donation Centre", "Scheduled"), ("Arjun M.", "Marina Community Blood Bank", "Scheduled"), ("Kabir D.", "Central Donation Centre", "Completed"))):
            y = 166+i*74
            s += [rect(124, y, 361, 1, "#eee7e5"), text(135, y+20, name, 12, "#29232b", 700),
                  text(135, y+36, center, 9, "#766870"), text(135, y+53, "Donation visit", 9, "#766870"),
                  rect(370, y+11, 98, 21, "#fff0e3" if status == "Scheduled" else "#e5f4ea", 8),
                  text(379, y+25, status, 9, "#854819" if status == "Scheduled" else "#28633e", 700)]
    return "".join(s)


STYLE = """
text{font-family:Arial,Helvetica,sans-serif}
.scene1,.scene2,.pick1,.pick2{opacity:0}
@media(prefers-reduced-motion:no-preference){
.scene0,.pick0{animation:p0 18s steps(1,end) infinite}
.scene1,.pick1{animation:p1 18s steps(1,end) infinite}
.scene2,.pick2{animation:p2 18s steps(1,end) infinite}
.label0{animation:l0 18s steps(1,end) infinite}
.label1{animation:l1 18s steps(1,end) infinite}
.label2{animation:l2 18s steps(1,end) infinite}}
@keyframes p0{0%,100%{opacity:1}33.333%,66.666%{opacity:0}}
@keyframes p1{0%{opacity:0}33.333%{opacity:1}66.666%,100%{opacity:0}}
@keyframes p2{0%,33.333%{opacity:0}66.666%{opacity:1}100%{opacity:0}}
@keyframes l0{0%,100%{fill:#f58b9e}33.333%,66.666%{fill:#e8d2d8}}
@keyframes l1{0%{fill:#e8d2d8}33.333%{fill:#f58b9e}66.666%,100%{fill:#e8d2d8}}
@keyframes l2{0%,33.333%{fill:#e8d2d8}66.666%{fill:#f58b9e}100%{fill:#e8d2d8}}
"""


def build(mobile=False):
    width, height = (560, 830) if mobile else (1120, 594)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img">',
         '<title>Life Savers · Animated donor network walkthrough</title>',
         '<desc>Illustrated overview, donor directory and appointment screens.</desc>',
         f'<style>{STYLE}</style><defs><linearGradient id="hero" x2="1" y2="1"><stop stop-color="#851833"/><stop offset="1" stop-color="#d83b50"/></linearGradient>',
         '<radialGradient id="glow"><stop stop-color="#c34b65" stop-opacity=".42"/><stop offset="1" stop-color="#c34b65" stop-opacity="0"/></radialGradient></defs>',
         rect(1, 1, width-2, height-2, "#261b26", 22, "#67404c")]
    if mobile:
        s += [text(27, 36, "COMMUNITY DONOR NETWORK", 13, "#f5a9b5", 700),
              text(25, 92, "Life Savers", 50, "#fff1ef", 700),
              text(28, 125, "Coordinate donors and donation visits.", 19, "#d8bdc5")]
        for i, label in enumerate(("Overview", "Donor directory", "Appointments")):
            x = 28+i*168
            s += [rect(x, 151, 153, 32, "#49303b", 8), f'<g class="pick{i}">{rect(x, 151, 153, 32, "#8c3048", 8)}</g>',
                  text(x+10, 172, label, 12, "#ffe2e5", 700)]
        tx, ty, scale = 25, 202, 1.02
    else:
        s += ['<circle cx="865" cy="290" r="270" fill="url(#glow)"/>',
              text(52, 73, "01 / COMMUNITY DONOR NETWORK", 21, "#f5a9b5", 700),
              text(48, 172, "Life", 78, "#fff1ef", 700), text(196, 172, "Savers", 78, "#f58b9e", 700),
              text(52, 231, "Coordinate donors and visits.", 27, "#d8bdc5"),
              rect(52, 270, 542, 1, "#65414e")]
        for i, label in enumerate(("Review the workspace", "Browse the donor directory", "Manage donation visits")):
            y = 321+i*60
            s += [f'<circle cx="67" cy="{y-8}" r="7" fill="#65414e"/>',
                  f'<g class="pick{i}"><circle cx="67" cy="{y-8}" r="15" fill="#f58b9e" opacity=".2"/><circle cx="67" cy="{y-8}" r="7" fill="#f58b9e"/></g>',
                  text(96, y, label, 24, "#f58b9e" if i == 0 else "#e8d2d8", 600, f'class="label{i}"')]
        s += [rect(52, 490, 542, 1, "#65414e"), text(52, 549, "Python + JavaScript", 22, "#d8bdc5"),
              text(594, 549, "SQLite", 22, "#f58b9e", 700, 'text-anchor="end"')]
        tx, ty, scale = 630, 44, .93
    for i in range(3):
        s.append(f'<g class="scene{i}" transform="translate({tx} {ty}) scale({scale})">{frame(i)}</g>')
    s.append("</svg>")
    return "".join(s)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for mobile in (False, True):
        name = "showcase-mobile.svg" if mobile else "showcase.svg"
        (OUT / name).write_text(build(mobile), encoding="utf-8")
