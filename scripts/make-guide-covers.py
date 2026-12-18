#!/usr/bin/env python3
"""Generate original flat SVG cover images for the editorial guides.

These are simple vector illustrations drawn from scratch (no stock assets),
so the site owns them outright and they carry no licensing risk.
"""
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "guides")
os.makedirs(OUT, exist_ok=True)

GREEN = "#176b45"
DARK = "#0e4c32"
LIME = "#d8f36a"
CREAM = "#f3f6f2"

MOTIFS = {
    "gave": """
      <rect x="500" y="200" width="180" height="150" rx="10" fill="{lime}" stroke="{dark}" stroke-width="10"/>
      <rect x="540" y="150" width="100" height="60" rx="10" fill="{lime}" stroke="{dark}" stroke-width="10"/>
      <path d="M590 150 C560 90 500 110 520 150 Z M590 150 C620 90 680 110 660 150 Z" fill="{cream}" stroke="{dark}" stroke-width="8" stroke-linejoin="round"/>
      <rect x="575" y="150" width="30" height="200" fill="{cream}" stroke="{dark}" stroke-width="6"/>
    """,
    "forbrug": """
      <path d="M470 150 L650 120 L670 300 L490 330 Z" fill="{lime}" stroke="{dark}" stroke-width="10" stroke-linejoin="round"/>
      <circle cx="520" cy="175" r="14" fill="{dark}"/>
      <text x="540" y="270" font-family="Arial, sans-serif" font-size="72" font-weight="bold" fill="{dark}">%</text>
    """,
    "dagligvarer": """
      <path d="M470 190 L670 190 L645 350 L495 350 Z" fill="{lime}" stroke="{dark}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M520 190 C520 130, 620 130, 620 190" fill="none" stroke="{dark}" stroke-width="10"/>
      <circle cx="520" cy="370" r="14" fill="{dark}"/><circle cx="620" cy="370" r="14" fill="{dark}"/>
    """,
    "elektronik": """
      <rect x="520" y="110" width="130" height="240" rx="22" fill="{lime}" stroke="{dark}" stroke-width="10"/>
      <rect x="540" y="140" width="90" height="160" rx="6" fill="{cream}"/>
      <circle cx="585" cy="322" r="9" fill="{dark}"/>
      <path d="M670 180 q30 -30 0 -60 M700 200 q55 -55 0 -110" fill="none" stroke="{dark}" stroke-width="10" stroke-linecap="round"/>
    """,
    "bolig": """
      <path d="M470 250 L570 165 L670 250" fill="none" stroke="{dark}" stroke-width="12" stroke-linejoin="round"/>
      <rect x="495" y="250" width="150" height="110" fill="{lime}" stroke="{dark}" stroke-width="10"/>
      <rect x="545" y="295" width="50" height="65" fill="{cream}" stroke="{dark}" stroke-width="6"/>
    """,
    "sport": """
      <path d="M470 300 C520 300 530 250 570 250 L670 250 C690 250 690 280 670 285 L600 295 L585 330 L470 330 Z" fill="{lime}" stroke="{dark}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M520 250 L560 210" stroke="{dark}" stroke-width="12" stroke-linecap="round"/>
    """,
    "pleje": """
      <rect x="540" y="150" width="90" height="200" rx="18" fill="{lime}" stroke="{dark}" stroke-width="10"/>
      <rect x="565" y="105" width="40" height="50" fill="{cream}" stroke="{dark}" stroke-width="8"/>
      <rect x="552" y="200" width="66" height="70" rx="8" fill="{cream}"/>
      <path d="M655 170 q35 60 0 120" fill="none" stroke="{dark}" stroke-width="10" stroke-linecap="round"/>
    """,
    "mode": """
      <path d="M520 170 L555 140 L585 170 L615 140 L650 170 L630 220 L625 330 L515 330 L510 220 Z" fill="{lime}" stroke="{dark}" stroke-width="10" stroke-linejoin="round"/>
      <path d="M555 140 q30 40 60 0" fill="none" stroke="{dark}" stroke-width="8"/>
    """,
    "kaeledyr": """
      <circle cx="585" cy="285" r="62" fill="{lime}" stroke="{dark}" stroke-width="10"/>
      <circle cx="525" cy="205" r="24" fill="{lime}" stroke="{dark}" stroke-width="9"/>
      <circle cx="585" cy="185" r="24" fill="{lime}" stroke="{dark}" stroke-width="9"/>
      <circle cx="645" cy="205" r="24" fill="{lime}" stroke="{dark}" stroke-width="9"/>
    """,
}

LABELS = {
    "forbrug": "FORBRUG",
    "dagligvarer": "DAGLIGVARER",
    "elektronik": "ELEKTRONIK",
    "bolig": "BOLIG",
    "sport": "SPORT",
    "pleje": "PLEJE",
    "mode": "MODE",
    "kaeledyr": "KÆLEDYR",
    "gave": "GAVEIDEER",
}

for key, motif in MOTIFS.items():
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450" role="img" aria-label="{LABELS[key]}">
  <rect width="800" height="450" fill="{GREEN}"/>
  <circle cx="700" cy="80" r="140" fill="{DARK}" opacity="0.35"/>
  <circle cx="90" cy="400" r="120" fill="{DARK}" opacity="0.25"/>
  <rect x="0" y="0" width="800" height="450" fill="none"/>
  {motif.format(lime=LIME, dark=DARK, cream=CREAM)}
  <text x="48" y="392" font-family="Arial, sans-serif" font-size="26" font-weight="bold" letter-spacing="4" fill="{CREAM}">{LABELS[key]}</text>
  <text x="48" y="424" font-family="Arial, sans-serif" font-size="16" fill="{LIME}">TilbudJagt.dk · redaktionel guide</text>
</svg>
'''
    with open(os.path.join(OUT, f"cover-{key}.svg"), "w") as f:
        f.write(svg)
    print("wrote", key)
