from __future__ import annotations

from pathlib import Path
from textwrap import wrap

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent.parent
TEXT_PATH = ROOT / "docs" / "demo.txt"
GIF_PATH = ROOT / "docs" / "demo.gif"

WIDTH = 1180
HEIGHT = 720
PADDING_X = 34
PADDING_Y = 26
LINE_HEIGHT = 28
HEADER_HEIGHT = 44
MAX_LINES = 20
BG = "#f4f1e8"
TERM = "#111827"
BAR = "#1f2937"
INK = "#e5e7eb"
GREEN = "#86efac"
YELLOW = "#fde68a"
RED = "#fca5a5"
BLUE = "#bfdbfe"
GRAY = "#94a3b8"


def load_font(size: int) -> ImageFont.ImageFont:
    candidates = [
        "C:/Windows/Fonts/consola.ttf",
        "C:/Windows/Fonts/CascadiaMono.ttf",
        "C:/Windows/Fonts/lucon.ttf",
    ]
    for candidate in candidates:
        path = Path(candidate)
        if path.exists():
            return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


FONT = load_font(22)
SMALL = load_font(18)


def classify(line: str) -> str:
    if line.startswith("$ "):
        return "cmd"
    if line.startswith("created ") or line.startswith("ok "):
        return "green"
    if line.startswith("Score:") or "agent readiness:" in line:
        return "yellow"
    if "[high]" in line or line.startswith("missing") or line.startswith("stale"):
        return "red"
    if line.startswith("Detected commands") or line.startswith("Agent files") or line.startswith("Suggestions"):
        return "blue"
    return "base"


def wrap_line(draw: ImageDraw.ImageDraw, text: str, max_width: int) -> list[str]:
    if not text:
        return [""]
    words = text.split(" ")
    lines: list[str] = []
    current = words[0]
    for word in words[1:]:
        candidate = f"{current} {word}"
        if draw.textlength(candidate, font=FONT) <= max_width:
            current = candidate
        else:
            lines.append(current)
            current = word
    lines.append(current)
    return lines


def render_frame(lines: list[str]) -> Image.Image:
    image = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(image)

    draw.rounded_rectangle((36, 34, WIDTH - 36, HEIGHT - 34), radius=10, fill=TERM)
    draw.rounded_rectangle((36, 34, WIDTH - 36, 34 + HEADER_HEIGHT), radius=10, fill=BAR)
    for index, color in enumerate(("#ef4444", "#f59e0b", "#22c55e")):
        x = 64 + index * 24
        draw.ellipse((x, 52, x + 12, 64), fill=color)

    y = 34 + HEADER_HEIGHT + PADDING_Y
    max_width = WIDTH - 72 - PADDING_X * 2
    for raw in lines[-MAX_LINES:]:
        wrapped = wrap_line(draw, raw, max_width)
        category = classify(raw)
        fill = {
            "cmd": INK,
            "green": GREEN,
            "yellow": YELLOW,
            "red": RED,
            "blue": BLUE,
            "base": INK,
        }[category]
        for piece in wrapped:
            draw.text((36 + PADDING_X, y), piece, font=FONT, fill=fill)
            y += LINE_HEIGHT

    draw.text((WIDTH - 230, HEIGHT - 56), "repo2agent demo", font=SMALL, fill=GRAY)
    return image


def main() -> None:
    lines = TEXT_PATH.read_text(encoding="utf-8").splitlines()
    frames: list[Image.Image] = []

    progressive: list[str] = []
    for line in lines:
        progressive.append(line)
        if line.startswith("$ ") and len(progressive) > 1:
            frames.append(render_frame(progressive[:-1]))
        frames.append(render_frame(progressive))

    if not frames:
        raise SystemExit("No demo lines found.")

    durations = [220] * len(frames)
    if durations:
        durations[0] = 700
        durations[-1] = 1400

    GIF_PATH.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(
        GIF_PATH,
        save_all=True,
        append_images=frames[1:],
        duration=durations,
        loop=0,
        optimize=False,
        disposal=2,
    )


if __name__ == "__main__":
    main()
