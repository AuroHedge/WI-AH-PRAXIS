"""Build the OPRI-branded municipal paper PDFs.

Takes the official ВсОШ task *and* answer PDFs and produces one document that
follows the OPRI brand template (``OPRI Branded Template var1 ver1``):

    page 1   brand cover  — logo, mono meta, amber Cormorant title, blurb,
                            rule, tag line, © OPRI footer
    page 2   contents     — section list with the real page ranges and times,
                            then the answers block, then the headline totals
    page 3+  the exam itself, verbatim, in a uniform A4 frame
    ...      the official answer paper, whose own title page marks the split

Task and answers are shipped as one file on purpose: the keys are printed *on*
the paper they belong to (the correct option is bold in the answer copy), so a
student who downloads a paper always has its keys, and an answer file can never
drift out of step with the tasks it belongs to.

The exam pages are *copied*, never redrawn: each is pulled into a scratch
document (so its own page numeral can be redacted), then placed as a page
XObject. The text stays selectable and the layout is untouched. The only mark
added to them is a small footer in the band reserved at the bottom.

Why a separate script and not a build step: the sources are official
documents supplied by hand, exactly like ``server/data/modules``. The
generated PDFs are committed under ``public/papers/`` so every host serves
them as static files.

Requires (dev only, not app dependencies):

    python -m pip install pymupdf fonttools

Usage:

    python scripts/build-paper-pdfs.py --src <dir with the official PDFs>

The fonts are downloaded from google/fonts on first run (OFL licensed) and
cached in ``scripts/pdf-fonts``.
"""

from __future__ import annotations

import argparse
import os
import sys
import urllib.request

import fitz
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

# ---------------------------------------------------------------- geometry

A4 = (596.0, 842.0)  # the template's page box, not the nominal 595.28

MARGIN = 72.0
RIGHT = A4[0] - MARGIN  # 524

AMBER = 0xC3992A
INK = 0x000000
GREY_BLUE = 0x798B99
GREY_FOOT = 0x4A606F
RULE = 0x888888

FONT_DIR = os.path.join(os.path.dirname(__file__), "pdf-fonts")
CACHE = os.path.join(FONT_DIR, ".raw")

# ---------------------------------------------------------------- papers

PAPERS = [
    {
        "slug": "municipal-2025-10-11",
        "source": "tasks-engl-10-11-mun-msk-25-26.pdf",
        "answers": "ans-engl-10-11-mun-msk-25-26.pdf",
        "answers_label": "Ответы и критерии оценивания",
        "year": "2025–2026",
        "stamp": "D:20250901000000+03'00'",
        "grade": "10–11",
        "grade_word": "10–11 классы",
        "total": 100,
        "minutes": 180,
    },
    {
        "slug": "municipal-2025-9",
        "source": "tasks-engl-9-mun-msk-25-26.pdf",
        "answers": "ans-engl-9-mun-msk-25-26.pdf",
        "answers_label": "Ответы и критерии оценивания",
        "year": "2025–2026",
        "stamp": "D:20250901000000+03'00'",
        "grade": "9",
        "grade_word": "9 класс",
        "total": 100,
        "minutes": 180,
    },
    {
        "slug": "municipal-2025-7-8",
        "source": "tasks-engl-7-8-mun-msk-25-26.pdf",
        "answers": "ans-engl-7-8-mun-msk-25-26.pdf",
        "answers_label": "Ключи",
        "year": "2025–2026",
        "stamp": "D:20250901000000+03'00'",
        "grade": "7–8",
        "grade_word": "7–8 классы",
        "total": 76,
        "minutes": 90,
    },
    {
        "slug": "municipal-2024-10-11",
        "source": "tasks-engl-10-11-mun-msk-24-25.pdf",
        "answers": "ans-engl-10-11-mun-msk-24-25.pdf",
        "answers_label": "Ответы и критерии оценивания",
        "year": "2024–2025",
        "stamp": "D:20240901000000+03'00'",
        "grade": "10–11",
        "grade_word": "10–11 классы",
        "total": 100,
        "minutes": 180,
    },
    {
        "slug": "municipal-2024-9",
        "source": "tasks-engl-9-mun-msk-24-25.pdf",
        "answers": "ans-engl-9-mun-msk-24-25.pdf",
        "answers_label": "Ответы и критерии оценивания",
        "year": "2024–2025",
        "stamp": "D:20240901000000+03'00'",
        "grade": "9",
        "grade_word": "9 класс",
        "total": 100,
        "minutes": 180,
    },
    {
        "slug": "municipal-2024-7-8",
        "source": "tasks-engl-7-8-mun-msk-24-25.pdf",
        "answers": "ans-engl-7-8-mun-msk-24-25.pdf",
        "answers_label": "Ключи",
        "year": "2024–2025",
        "stamp": "D:20240901000000+03'00'",
        "grade": "7–8",
        "grade_word": "7–8 классы",
        "total": 82,
        "minutes": 90,
    },
]

# Russian plural for the headline score: 82 балла, 76 баллов, 100 баллов.
def points_word(value: int) -> str:
    if 11 <= value % 100 <= 14:
        return "баллов"
    last = value % 10
    if last == 1:
        return "балл"
    if last in (2, 3, 4):
        return "балла"
    return "баллов"

# Section headings as they appear in the official papers.
HEADS = ["LISTENING", "READING", "USE OF ENGLISH", "WRITING"]


# ---------------------------------------------------------------- fonts

def _download(url: str, cache_name: str) -> str:
    os.makedirs(CACHE, exist_ok=True)
    target = os.path.join(CACHE, cache_name)
    if not os.path.exists(target):
        print(f"    downloading {cache_name}")
        with urllib.request.urlopen(url) as response:
            data = response.read()
        with open(target, "wb") as out:
            out.write(data)
    return target


def _instance(src: str, axes: dict[str, float], out: str) -> None:
    font = TTFont(src)
    known = {axis.axisTag for axis in font["fvar"].axes}
    inst = instantiateVariableFont(
        font, {k: v for k, v in axes.items() if k in known}, updateFontNames=True
    )
    inst.save(out)


def ensure_fonts() -> dict[str, str]:
    """Return `{role: absolute path}` for every face the cover uses."""
    os.makedirs(FONT_DIR, exist_ok=True)
    base = "https://raw.githubusercontent.com/google/fonts/main"

    variable = [
        ("CormorantGaramond-var.ttf", "ofl/cormorantgaramond/CormorantGaramond[wght].ttf"),
        (
            "CormorantGaramond-Italic-var.ttf",
            "ofl/cormorantgaramond/CormorantGaramond-Italic[wght].ttf",
        ),
        ("Inter-var.ttf", "ofl/inter/Inter[opsz,wght].ttf"),
    ]
    static = [
        ("DMMono-Light.ttf", "ofl/dmmono/DMMono-Light.ttf"),
        ("DMMono-Regular.ttf", "ofl/dmmono/DMMono-Regular.ttf"),
    ]

    for cache_name, repo_path in variable + static:
        _download(f"{base}/{repo_path}", cache_name)

    want = {
        "title": ("CormorantGaramond-var.ttf", {"wght": 500}, "CormorantGaramond-Medium.ttf"),
        "title_bold_it": (
            "CormorantGaramond-Italic-var.ttf",
            {"wght": 700},
            "CormorantGaramond-BoldItalic.ttf",
        ),
        "motto": (
            "CormorantGaramond-Italic-var.ttf",
            {"wght": 500},
            "CormorantGaramond-MediumItalic.ttf",
        ),
        "ui": ("Inter-var.ttf", {"wght": 400, "opsz": 14}, "Inter-Regular.ttf"),
        "ui_mid": ("Inter-var.ttf", {"wght": 500, "opsz": 14}, "Inter-Medium.ttf"),
    }

    paths = {
        "mono": os.path.join(CACHE, "DMMono-Regular.ttf"),
        "mono_light": os.path.join(CACHE, "DMMono-Light.ttf"),
    }

    for role, (cache_name, axes, filename) in want.items():
        out = os.path.join(FONT_DIR, filename)
        if not os.path.exists(out):
            _instance(os.path.join(CACHE, cache_name), axes, out)
        paths[role] = out

    return paths


# ---------------------------------------------------------------- text

class Sheet:
    """One page, plus the measurement and alignment helpers a cover needs.

    Fonts are registered per page. A PDF resource dictionary is per page, so a
    face inserted on page 2 is invisible to page 3 — registering from a
    document-level cache produced empty boxes on the second page only.
    """

    def __init__(self, doc: fitz.Document, fonts: dict[str, str], frame=fitz.Rect(0, 0, *A4)):
        self.page = doc.new_page(width=frame.width, height=frame.height)
        self.page.draw_rect(frame, color=None, fill=(1, 1, 1))
        self.paths = fonts
        self._registered: set[str] = set()

    def width(self, text: str, role: str, size: float) -> float:
        return fitz.Font(fontfile=self.paths[role]).text_length(text, size)

    def text(
        self,
        x: float,
        baseline: float,
        text: str,
        role: str,
        size: float,
        color: int = INK,
        align: str = "left",
    ) -> float:
        """Draw one run. `align` is left | right (x is then the right edge) |
        centre (x is then the centre). Returns the x just past the run."""
        w = self.width(text, role, size)

        if align == "right":
            x -= w
        elif align == "centre":
            x -= w / 2

        if role not in self._registered:
            self.page.insert_font(fontname=role, fontfile=self.paths[role])
            self._registered.add(role)

        rgb = (((color >> 16) & 0xFF) / 255, ((color >> 8) & 0xFF) / 255, (color & 0xFF) / 255)
        self.page.insert_text((x, baseline), text, fontname=role, fontsize=size, color=rgb)
        return x + w

    def mono(self, x, baseline, text, size, color, align="left", bold=False):
        """DM Mono has no Cyrillic. The template itself falls back to a grotesk
        for its one Russian word, so Cyrillic runs go to the UI face and the
        Latin runs to the mono face — decided by the string, not by the caller."""
        role = "mono" if text.isascii() else "ui"
        return self.text(x, baseline, text, role, size, color, align)

    def rule(self, y: float, x0: float = 75.0, x1: float = 520.0) -> None:
        colour = (((RULE >> 16) & 0xFF) / 255,) * 3
        self.page.draw_line((x0, y), (x1, y), color=colour, width=1)


def wrap(text: str, sheet: Sheet, role: str, size: float, limit: float) -> list[str]:
    lines: list[str] = []
    current = ""

    for word in text.split():
        trial = f"{current} {word}".strip()

        if current and sheet.width(trial, role, size) > limit:
            lines.append(current)
            current = word
        else:
            current = trial

    if current:
        lines.append(current)

    return lines


def fit_size(text: str, sheet: Sheet, role: str, size: float, limit: float, floor: float) -> float:
    while size > floor and sheet.width(text, role, size) > limit:
        size -= 0.5
    return size


# ---------------------------------------------------------------- cover

def draw_cover(doc, fonts, paper, logo_bytes) -> None:
    sheet = Sheet(doc, fonts)

    # logo, at the template's exact placement
    rect = fitz.Rect(65.625, 44.429, 219.375, 129.929)
    sheet.page.insert_image(rect, stream=logo_bytes)

    # top-right meta, three mono lines, right-aligned to the text column
    for baseline, line in (
        (80.93, "OLYMPIAD PREPARATION"),
        (94.40, "AND RESOURCES INITIATIVE"),
        (107.88, "ВсОШ %s · %s" % (paper["year"], paper["grade_word"].upper())),
    ):
        sheet.mono(RIGHT, baseline, line, 9.0, GREY_BLUE, align="right")

    # kicker: the template's "— DOCUMENT TOPIC" line. DM Mono has no Cyrillic
    # (the template itself falls back to a grotesk for «далее»), so this run is
    # the UI face at the template's 10pt.
    sheet.text(MARGIN, 499.67, "— ЗАДАНИЯ И ОТВЕТЫ", "ui", 10.0, INK)

    # Title, the template's one-two: an amber bold-italic word, then the rest
    # upright, then a second line. The template's gap between the italic and the
    # upright run is 12.15pt at 52pt — larger than the advance width, because an
    # italic overhangs to the right and would otherwise collide.
    x = sheet.text(MARGIN, 567.74, "Муниципальный", "title_bold_it", 52.0, AMBER)
    sheet.text(x + 12.15, 567.74, "этап", "title", 52.0, INK)

    size = fit_size("Английский язык", sheet, "title", 52.0, RIGHT - MARGIN, 36.0)
    sheet.text(MARGIN, 630.71, "Английский язык", "title", size, INK)

    # blurb
    blurb = (
        f"Полный вариант муниципального этапа по английскому языку, "
        f"{paper['grade_word']}. {paper['minutes']} минут, "
        f"{paper['total']} {points_word(paper['total'])}. Задания и ответы."
    )
    blurb_lines = wrap(blurb, sheet, "ui", 13.5, RIGHT - MARGIN)
    for index, line in enumerate(blurb_lines):
        sheet.text(MARGIN, 675.49 + index * 21.5, line, "ui", 13.5, INK)

    # rule + tags + footer, as in the template. The rule hangs under the blurb
    # at a fixed gap, so a longer blurb pushes it down instead of crossing it.
    sheet.rule(675.49 + (len(blurb_lines) - 1) * 21.5 + 30.0)

    tags = f"всерос · английский · мэ · {paper['grade']}"
    sheet.text((MARGIN + RIGHT) / 2, 753.35, tags, "ui", 13.0, GREY_BLUE, align="centre")

    sheet.text(
        MARGIN,
        800.69,
        "© 2025-2026 Olympiad Preparation & Resources Initiative (далее OPRI)",
        "ui",
        8.4,
        GREY_FOOT,
    )
    sheet.text(RIGHT, 800.69, "1", "ui", 9.0, INK, align="right")


# ---------------------------------------------------------------- contents

def draw_contents(doc, fonts, paper, sections) -> None:
    sheet = Sheet(doc, fonts)

    # the small mark in the header, plus the running credit
    meta = fitz.Rect(475.1, 22.6, 542.6, 60.9)
    sheet.page.insert_image(meta, stream=paper["logo_bytes"])

    sheet.text(MARGIN, 44.0, "© OPRI", "ui", 8.4, GREY_FOOT)

    sheet.text((MARGIN + RIGHT) / 2, 152.0, "Содержание", "title", 34.0, INK, align="centre")

    # One mono subline names the document, so the page answers "contents of
    # what?" without repeating the cover's title stack.
    sheet.text(
        (MARGIN + RIGHT) / 2,
        182.0,
        "ВсОШ %s · английский язык · %s" % (paper["year"], paper["grade_word"]),
        "ui",
        11.0,
        GREY_BLUE,
        align="centre",
    )

    sheet.rule(206.0, MARGIN, RIGHT)

    # Two blocks: the exam, then the keys. The answers are listed by their real
    # page range, so the contents still answers "where do the keys start?"
    # without a second page of navigation.
    step = 52.0
    top = 256.0

    def block(title: str, baseline: float) -> float:
        sheet.text(MARGIN, baseline, title, "ui_mid", 10.0, GREY_BLUE)
        return baseline + 26.0

    cursor = block("ЗАДАНИЯ", top)

    for index, section in enumerate(sections):
        baseline = cursor + 12.0

        sheet.mono(94.0, baseline, section["range"], 10.5, GREY_BLUE)
        sheet.text(160.0, baseline, section["name"], "ui_mid", 13.5, INK)

        # Time line under the name. Not a point value per section: on these
        # papers the section heads and their task sums disagree (Use of English
        # is headed 40 points, its tasks add to 45), so printing a per-section
        # figure would expose a discrepancy that belongs to the source. The
        # totals line states the paper's own headline numbers instead.
        sheet.text(
            160.0,
            baseline + 16.0,
            f"{section['minutes']} мин",
            "ui",
            11.0,
            GREY_BLUE,
        )

        # A hairline between rows, not under the last one: it reads as a table
        # without drawing a box around one.
        if index < len(sections) - 1:
            sheet.rule(baseline + 26.0, 94.0, RIGHT)

        cursor = baseline + 26.0

    cursor = block("ОТВЕТЫ", cursor + 34.0)

    for index, part in enumerate(paper["key_parts"]):
        baseline = cursor + 12.0

        sheet.mono(94.0, baseline, part["range"], 10.5, GREY_BLUE)
        sheet.text(160.0, baseline, part["label"], "ui_mid", 13.5, INK)

        if index < len(paper["key_parts"]) - 1:
            sheet.rule(baseline + 26.0, 94.0, RIGHT)

        cursor = baseline + 26.0

    # The paper's shape, stated once. Deliberately not a "страниц" count: the
    # document has two pages of cover, so any number here would disagree with
    # the page numbers the reader sees.
    totals = cursor + 40.0
    sheet.rule(totals - 18.0, 94.0, RIGHT)
    sheet.mono(160.0, totals, f"{paper['minutes']} минут", 11.0, GREY_FOOT)
    sheet.mono(
        RIGHT,
        totals,
        f"{paper['total']} {points_word(paper['total'])}",
        11.0,
        GREY_FOOT,
        align="right",
    )

    sheet.rule(812.0)
    sheet.text(MARGIN, 830.0, "2", "ui", 9.0, INK)
    sheet.text(
        RIGHT,
        830.0,
        "Disce. Vince. Redi.",
        "motto",
        12.0,
        GREY_BLUE,
        align="right",
    )


# ---------------------------------------------------------------- body

def scan(doc) -> list[dict]:
    """Find where each section starts, and how long it runs, in source pages.

    Matched on an *exact* line, not a substring: "READING" appears in running
    text ("Reading Task 1"), but the heading is always the whole line. Page 1
    carries the exam's own title block down to y≈138, so the heading there is
    below the 130pt band a fixed cutoff would use — hence a line scan.
    """
    starts: list[tuple[int, str]] = []
    seen: set[str] = set()

    for index, page in enumerate(doc):
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                label = "".join(span["text"] for span in line["spans"]).strip()

                if label in HEADS and label not in seen:
                    seen.add(label)
                    starts.append((index, label))

    out = []

    for position, (page_index, name) in enumerate(starts):
        next_page = starts[position + 1][0] if position + 1 < len(starts) else len(doc)
        out.append({"page": page_index, "end": next_page, "name": name})

    return out


def section_minutes(doc, sections) -> None:
    """Read the official `Time: N minutes` line that follows each heading."""
    import re

    for section in sections:
        page = doc[section["page"]]
        lines = [
            "".join(span["text"] for span in line["spans"]).strip()
            for block in page.get_text("dict")["blocks"]
            for line in block.get("lines", [])
        ]

        try:
            start = lines.index(section["name"])
        except ValueError:
            start = 0

        found = None

        for line in lines[start : start + 4]:
            match = re.search(r"Time:\s*(\d+)\s*minutes", line)

            if match:
                found = int(match.group(1))
                break

        section["minutes"] = found or 0


def draw_body(doc, fonts, source, start_number: int, credit: str) -> int:
    """Append a source PDF's pages, scaled into the A4 frame, with our footer.

    A footer band is reserved at the bottom of every page, so the scaled page
    never reaches it — the 7–8 sheet is 595×842, which would otherwise be a
    pixel-perfect fit and push our footer off the page.

    The official papers print their own centred page number, which would leave
    two different numbers at the bottom of one page. It is *redacted* rather
    than painted over: a white rectangle hides the glyph but leaves it in the
    text layer, so Ctrl+F would still find a stray numeral. Only a bare digit in
    the bottom band is touched; the paper's text is never altered.

    Returns the next unused document page number.
    """
    band = 46.0
    avail_h = A4[1] - band
    number = start_number

    for index in range(len(source)):
        page = doc.new_page(width=A4[0], height=A4[1])
        page.draw_rect(fitz.Rect(0, 0, *A4), color=None, fill=(1, 1, 1))

        scratch = _strip_page_number(source, index)

        scale = min(
            A4[0] / scratch[0].rect.width, avail_h / scratch[0].rect.height, 1.0
        )
        width = scratch[0].rect.width * scale
        height = scratch[0].rect.height * scale
        left = (A4[0] - width) / 2

        page.show_pdf_page(
            fitz.Rect(left, 0, left + width, height), scratch, 0
        )
        scratch.close()

        _footer(page, fonts, A4[1] - 22.0, number, credit)
        number += 1

    return number


def _strip_page_number(source, index) -> fitz.Document:
    """Copy one source page into a scratch document and redact its numeral."""
    scratch = fitz.open()
    scratch.insert_pdf(source, from_page=index, to_page=index)
    page = scratch[0]

    for block in source[index].get_text("blocks"):
        text = block[4].strip()

        if not text.isdigit() or block[3] < source[index].rect.height - 70:
            continue

        page.add_redact_annot(
            fitz.Rect(block[0] - 4, block[1] - 4, block[2] + 4, block[3] + 4),
            fill=(1, 1, 1),
        )

    page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)

    return scratch


def _footer(page, fonts, y, number, credit: str) -> None:
    mono = fonts["mono_light"]
    ui = fonts["ui"]
    page.insert_font(fontname="mono_light", fontfile=mono)
    page.insert_font(fontname="ui", fontfile=ui)

    grey = (
        ((GREY_BLUE >> 16) & 0xFF) / 255,
        ((GREY_BLUE >> 8) & 0xFF) / 255,
        (GREY_BLUE & 0xFF) / 255,
    )

    # DM Mono has no Cyrillic; the Russian answer credit goes to the UI face,
    # exactly like the cover's mono helper does.
    page.insert_text(
        (MARGIN, y),
        credit,
        fontname="mono_light" if credit.isascii() else "ui",
        fontsize=7.0 if credit.isascii() else 6.6,
        color=grey,
    )

    digits = str(number)
    width = fitz.Font(fontfile=ui).text_length(digits, 8.0)
    page.insert_text(
        (RIGHT - width, y),
        digits,
        fontname="ui",
        fontsize=8.0,
        color=(0, 0, 0),
    )


# ---------------------------------------------------------------- build

def _pin_identity(path: str) -> None:
    """Make the output reproducible byte for byte.

    The files are committed, so two builds from the same sources should be the
    same bytes. MuPDF generates a random document `/ID` at save time, which was
    the only remaining diff. It is rewritten here to a fixed value — same
    length as what it replaces, so the xref offsets stay valid and the file
    needs no reparse.
    """
    import re

    fixed = b"<0123456789ABCDEF0123456789ABCDEF><0123456789ABCDEF0123456789ABCDEF>"
    ident = re.compile(rb"/ID\s*\[\s*<[0-9A-Fa-f]{32}>\s*<[0-9A-Fa-f]{32}>\s*\]")

    with open(path, "rb") as handle:
        data = handle.read()

    def identity(match: re.Match) -> bytes:
        width = len(match.group(0))
        return b"/ID[" + fixed + b"]"[:width]

    with open(path, "wb") as handle:
        handle.write(ident.sub(identity, data))


def build(paper, source_dir, out_dir) -> None:
    source = fitz.open(os.path.join(source_dir, paper["source"]))
    answers = fitz.open(os.path.join(source_dir, paper["answers"]))
    sections = scan(source)
    section_minutes(source, sections)

    # Document page k = source page k + 3 (cover = 1, contents = 2), and the
    # answers follow straight after the exam, so their range starts one page
    # past the last task page.
    for section in sections:
        first = section["page"] + 3
        last = section["end"] + 3 - 1
        section["range"] = str(first) if first == last else f"{first}–{last}"

    key_start = len(source) + 3
    key_end = key_start + len(answers) - 1
    paper = {
        **paper,
        "key_parts": [
            {
                "label": paper["answers_label"],
                "range": (
                    str(key_start)
                    if key_start == key_end
                    else f"{key_start}–{key_end}"
                ),
            }
        ],
    }

    doc = fitz.open()

    with open(os.path.join(os.path.dirname(__file__), "pdf", "opri-mark.png"), "rb") as handle:
        logo_bytes = handle.read()

    paper = {**paper, "logo_bytes": logo_bytes}

    fonts = ensure_fonts()

    draw_cover(doc, fonts, paper, logo_bytes)
    draw_contents(doc, fonts, paper, sections)

    credit = "OPRI · Olympiad Preparation & Resources Initiative"
    number = draw_body(doc, fonts, source, 3, credit)
    draw_body(
        doc,
        fonts,
        answers,
        number,
        "OPRI · " + paper["answers_label"].lower(),
    )

    doc.subset_fonts()
    doc.set_metadata(
        {
            "title": f"Муниципальный этап — английский язык, {paper['grade_word']}",
            "author": "Olympiad Preparation & Resources Initiative (OPRI)",
            "subject": f"ВсОШ {paper['year']}, муниципальный этап",
            "creator": "OPRI",
            "producer": "OPRI paper builder",
            # Fixed, so a rebuild is not a diff. The stamp records the year the
            # papers were published for, not the machine that rendered the file.
            "creationDate": paper["stamp"],
            "modDate": paper["stamp"],
        }
    )

    os.makedirs(out_dir, exist_ok=True)
    target = os.path.join(out_dir, f"{paper['slug']}.pdf")
    doc.save(target, garbage=4, deflate=True)
    doc.close()
    source.close()
    answers.close()

    _pin_identity(target)

    print(
        f"  {paper['slug']}.pdf  {os.path.getsize(target) / 1024:.0f} KB  "
        f"({len(sections)} sections + {len(paper['key_parts'])} answer block)"
    )


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--src", required=True, help="directory holding the official task and answer PDFs"
    )
    parser.add_argument("--out", default=os.path.join("public", "papers"))
    args = parser.parse_args()

    for paper in PAPERS:
        print(f"building {paper['slug']}")
        build(paper, args.src, args.out)

    return 0


if __name__ == "__main__":
    sys.exit(main())
