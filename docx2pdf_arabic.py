# -*- coding: utf-8 -*-
"""
docx2pdf_arabic.py — تحويل ملف وورد عربي إلى PDF مطبعي أنيق بخط أميري.

المزايا:
  - عناوين رئيسية وفرعية مميزة (حجم/وزن/محاذاة/فاصل زخرفي).
  - نص عربي RTL مضبوط الأطراف مع دعم الأرقام والكلمات اللاتينية.
  - استخراج الحواشي المضمنة داخل المتن على الصيغة: (١: نص الحاشية)
    ووضعها أسفل الصفحة نفسها بفاصل مطبعي وترقيم تلقائي متسلسل.
  - دعم حواشي وورد الحقيقية (footnotes.xml) إن وُجدت.
  - ترقيم الصفحات بالأرقام العربية-الهندية، وعدم ترك العنوان يتيماً أسفل الصفحة.

الاستخدام:
  python3 docx2pdf_arabic.py input.docx [output.pdf]
  (إن لم تحدد اسم المخرج يكون اسم المدخلات بامتداد .pdf)

المتطلبات:
  pip install python-docx arabic-reshaper python-bidi reportlab lxml
  خط أميري يُنزَّل تلقائياً عند أول تشغيل إلى مجلد fonts بجوار الأداة.
"""
import os
import re
import shutil
import sys
import urllib.request
import zipfile

import arabic_reshaper
from bidi.algorithm import get_display
from docx import Document
from lxml import etree
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

FONT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")
AMIRI_REG = os.path.join(FONT_DIR, "Amiri-Regular.ttf")
AMIRI_BOLD = os.path.join(FONT_DIR, "Amiri-Bold.ttf")
AMIRI_ZIP_URL = (
    "https://github.com/aliftype/amiri/releases/download/1.003/"
    "Amiri-1.003.zip"
)


def ensure_fonts():
    if os.path.exists(AMIRI_REG) and os.path.exists(AMIRI_BOLD):
        return
    os.makedirs(FONT_DIR, exist_ok=True)
    zpath = os.path.join(FONT_DIR, "amiri.zip")
    print("جارٍ تنزيل خط أميري...")
    urllib.request.urlretrieve(AMIRI_ZIP_URL, zpath)
    wanted = {"Amiri-Regular.ttf", "Amiri-Bold.ttf"}
    with zipfile.ZipFile(zpath) as z:
        for n in z.namelist():
            base = os.path.basename(n)
            if base in wanted:
                with z.open(n) as src, \
                        open(os.path.join(FONT_DIR, base), "wb") as dst:
                    shutil.copyfileobj(src, dst)
    os.remove(zpath)

MARK = "\ue000"
W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
AR_INDIC = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
INLINE_FN = re.compile(r"\(\s*([0-9٠-٩]{1,3})\s*[:：]\s*(.*?)\)")

PAGE_W, PAGE_H = A4
M_TOP, M_BOTTOM, M_OUT, M_IN = 2.4 * cm, 2.5 * cm, 2.2 * cm, 2.6 * cm
FN_SIZE, FN_LEAD = 9.5, 15.5

STYLES = {
    "title": dict(size=26, lead=40, font="Amiri-Bold", align="center",
                  before=6, after=10, rule=False),
    "subtitle": dict(size=15, lead=26, font="Amiri", align="center",
                     before=0, after=18, rule=False),
    "h1": dict(size=17, lead=30, font="Amiri-Bold", align="center",
               before=22, after=10, rule=True),
    "h2": dict(size=16, lead=27, font="Amiri-Bold", align="right",
               before=15, after=8, rule=False),
    "h3": dict(size=14, lead=24, font="Amiri-Bold", align="right",
               before=11, after=6, rule=False),
    "p":  dict(size=13.5, lead=25, font="Amiri", align="justify",
               before=0, after=7, rule=False),
    "li": dict(size=13.5, lead=25, font="Amiri", align="justify",
               before=0, after=5, rule=False, hang=16),
}

RESHAPER = arabic_reshaper.ArabicReshaper(
    configuration={"delete_harakat": False, "support_ligatures": True})


def shape(text):
    return RESHAPER.reshape(text)


def width(text, font, size):
    return pdfmetrics.stringWidth(text, font, size)


def ar_num(n):
    return str(n).translate(AR_INDIC)


# ------------------------------------------------------------------ input
def real_footnotes(path):
    try:
        with zipfile.ZipFile(path) as z:
            root = etree.fromstring(z.read("word/footnotes.xml"))
    except (KeyError, etree.XMLSyntaxError, OSError):
        return {}
    out = {}
    for fn in root.iter(f"{{{W_NS}}}footnote"):
        fid = fn.get(f"{{{W_NS}}}id")
        if fid in ("-1", "0", None):
            continue
        txt = "".join(t.text or "" for t in fn.iter(f"{{{W_NS}}}t")).strip()
        if txt:
            out[fid] = txt
    return out


def clean_text(t):
    t = t.replace("\u2060", "")
    t = t.replace("\u25cf", "\u2022")
    t = t.replace("\t", " ")
    return re.sub(r"[ \u00a0]+", " ", t).strip()


def read_docx(path):
    real_fns = real_footnotes(path)
    store, counter = {}, 0
    items = []
    prev_kind = None
    for p in Document(path).paragraphs:
        raw = p.text
        ids = []
        if real_fns:
            parts = []
            for node in p._p.iter():
                tag = etree.QName(node).localname
                if tag == "t" and node.text:
                    parts.append(node.text)
                elif tag == "footnoteReference":
                    rfid = node.get(f"{{{W_NS}}}id")
                    if rfid in real_fns:
                        counter += 1
                        store[str(counter)] = real_fns[rfid]
                        ids.append(str(counter))
                    parts.append(MARK)
            raw = "".join(parts)

        inline_fns = []

        def repl(m):
            inline_fns.append(m.group(2).strip())
            return MARK

        raw = INLINE_FN.sub(repl, raw)
        for f in inline_fns:
            counter += 1
            store[str(counter)] = f
            ids.append(str(counter))

        style = p.style.name if p.style is not None else ""
        sl = style.lower().replace(" ", "")
        if style == "Cover Title" or style == "Title":
            kind = "title"
        elif style == "Subtitle":
            kind = "subtitle"
        elif style == "Heading 1":
            kind = "h1"
        elif style == "Heading 2":
            kind = "h2"
        elif style == "Run-in Head" or sl.startswith("heading"):
            kind = "h3"
        elif prev_kind == "title" and raw.strip():
            kind = "subtitle"
        else:
            kind = "li" if raw.strip().startswith("\u2022") else "p"
        prev_kind = kind if raw.strip() else prev_kind
        raw = clean_text(raw)
        if not raw:
            continue
        items.append(dict(kind=kind, text=raw, ids=ids))
    return items, store


# ------------------------------------------------------------------ layout
def wrap(tokens, max_w, font, size, cont_w=None):
    if cont_w is None:
        cont_w = max_w
    lines, cur, cur_w = [], [], 0.0
    sp = width(" ", font, size)
    for tok in tokens:
        tw = width(tok, font, size)
        lim = max_w if not lines else cont_w
        add = tw if not cur else tw + sp
        if cur and cur_w + add > lim:
            lines.append(cur)
            cur, cur_w = [tok], tw
        else:
            cur.append(tok)
            cur_w += add
    if cur:
        lines.append(cur)
    return lines


def prepare(items, fn_store):
    body_right = PAGE_W - M_IN
    body_left = M_OUT
    body_w = body_right - body_left

    for it in items:
        st = STYLES[it["kind"]]
        it["st"] = st
        tokens = shape(it["text"]).split(" ")
        hang = st.get("hang", 0)
        it["lines"] = wrap(tokens, body_w, st["font"], st["size"],
                           cont_w=body_w - hang)
        queue = list(it["ids"])
        it["line_ids"] = []
        for ln in it["lines"]:
            cnt = "".join(ln).count(MARK)
            it["line_ids"].append([queue.pop(0) for _ in range(cnt)])

    fn_lines = {}
    for fid, text in fn_store.items():
        prefix_w = width(ar_num(int(fid)) + " ", "Amiri-Bold", FN_SIZE)
        tokens = shape(text).split(" ")
        fn_lines[fid] = wrap(tokens, body_w - 14 - prefix_w, "Amiri", FN_SIZE)
    return body_right, body_left, fn_lines


# ------------------------------------------------------------------ drawing
def draw_token(c, cursor, y, vt, font, size, pending):
    """Draw one visual token right-to-left starting at cursor (right edge).

    The token may contain MARK chars; each becomes a superscript footnote
    number drawn at its position. Returns the new cursor (left edge)."""
    parts = vt.split(MARK)
    x = cursor
    for j in range(len(parts) - 1, -1, -1):
        part = parts[j]
        if part:
            pw = width(part, font, size)
            c.drawString(x - pw, y, part)
            x -= pw
        if j > 0:
            fid = pending.pop(0) if pending else "1"
            ms = ar_num(int(fid))
            msize = size * 0.62
            mw = width(ms, "Amiri", msize)
            c.setFont("Amiri", msize)
            c.drawString(x - mw, y + size * 0.32, ms)
            c.setFont(font, size)
            x -= mw + size * 0.06
    return x


def draw_line(c, right_x, y, vis, st, pending, justify, left_x):
    vtoks = vis.split(" ")
    font, size = st["font"], st["size"]
    c.setFont(font, size)
    clean = [t.replace(MARK, "") for t in vtoks]
    ws = [width(t, font, size) for t in clean]
    sp = width(" ", font, size)
    n = len(vtoks)
    natural = sum(ws) + sp * (n - 1)
    gap = sp
    if st["align"] == "center":
        right_x = (PAGE_W + natural) / 2.0
    elif justify and n > 1 and natural < right_x - left_x:
        gap = sp + (right_x - left_x - natural) / (n - 1)
    cursor = right_x
    for i in range(n - 1, -1, -1):
        cursor = draw_token(c, cursor, y, vtoks[i], font, size, pending)
        if i > 0:
            cursor -= gap
    return natural


def fn_block_height(fn_ids, fn_lines):
    return 8.0 + sum(len(fn_lines[f]) * FN_LEAD for f in fn_ids)


def draw_fn_block(c, fn_ids, fn_lines, body_right, body_left, bottom):
    block_h = fn_block_height(fn_ids, fn_lines)
    fy = bottom + block_h - FN_LEAD
    c.setLineWidth(0.5)
    c.line(body_right - 130, fy + FN_LEAD + 2, body_right, fy + FN_LEAD + 2)
    for fid in fn_ids:
        prefix = ar_num(int(fid)) + " "
        pw = width(prefix, "Amiri-Bold", FN_SIZE)
        lines = fn_lines[fid]
        for li, ln in enumerate(lines):
            vis = get_display(" ".join(ln), base_dir="R")
            rx = body_right
            if li == 0:
                c.setFont("Amiri-Bold", FN_SIZE)
                c.drawString(rx - pw, fy, prefix)
                c.setFont("Amiri", FN_SIZE)
                rx -= pw
            st = dict(font="Amiri", size=FN_SIZE, align="right")
            draw_line(c, rx, fy, vis, st, [], False, body_left)
            fy -= FN_LEAD


# ------------------------------------------------------------------ engine
def unit_height(items, ii, li):
    it = items[ii]
    st = it["st"]
    h = st["lead"]
    if li == 0:
        h += st["before"]
    if li == len(it["lines"]) - 1:
        h += st["after"]
        if st["rule"]:
            h += 8
    return h


def render(items, fn_store, out_path, title=""):  # noqa: C901
    body_right, body_left, fn_lines = prepare(items, fn_store)

    stream = [(ii, li) for ii, it in enumerate(items)
              for li in range(len(it["lines"]))]

    c = canvas.Canvas(out_path, pagesize=A4)
    c.setTitle(title or "مستند")
    page_no = 0
    pos = 0

    while pos < len(stream):
        page_no += 1
        page_units, page_fn_ids = [], []

        reserve = 0.0
        for _pass in range(3):
            bottom = M_BOTTOM + reserve
            y = PAGE_H - M_TOP
            units, fids = [], []
            k = pos
            while k < len(stream):
                ii, li = stream[k]
                it = items[ii]
                st = it["st"]
                h = unit_height(items, ii, li)
                if it["kind"] != "p" and li == 0:
                    if y - h - 2 * STYLES["p"]["lead"] < bottom:
                        break
                if y - h < bottom:
                    break
                units.append((ii, li))
                fids.extend(it["line_ids"][li])
                y -= h
                k += 1
            new_reserve = fn_block_height(fids, fn_lines) + 6 if fids else 0.0
            if units == page_units and abs(new_reserve - reserve) < 0.5:
                break
            page_units, page_fn_ids = units, fids
            reserve = new_reserve

        y = PAGE_H - M_TOP
        for ii, li in page_units:
            it = items[ii]
            st = it["st"]
            if li == 0:
                y -= st["before"]
            y -= st["lead"]
            ln = it["lines"][li]
            vis = get_display(" ".join(ln), base_dir="R")
            pending = list(it["line_ids"][li])
            justify = st["align"] == "justify" and li < len(it["lines"]) - 1
            rx = body_right - (st.get("hang", 0) if li > 0 else 0)
            draw_line(c, rx, y, vis, st, pending, justify, body_left)
            if li == len(it["lines"]) - 1 and st["rule"]:
                c.setLineWidth(0.7)
                y -= 8
                c.line(PAGE_W / 2 - 80, y + 2, PAGE_W / 2 + 80, y + 2)
            if li == len(it["lines"]) - 1:
                y -= st["after"]

        if page_fn_ids:
            draw_fn_block(c, page_fn_ids, fn_lines, body_right, body_left,
                          M_BOTTOM)

        c.setFont("Amiri", 10)
        c.drawCentredString(PAGE_W / 2, M_BOTTOM - 32, ar_num(page_no))
        c.showPage()

        pos += len(page_units)
        if not page_units:
            pos += 1

    c.save()
    return page_no


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    src = sys.argv[1]
    dst = (sys.argv[2] if len(sys.argv) > 2 else
           os.path.splitext(src)[0] + ".pdf")
    ensure_fonts()
    items, fn_store = read_docx(src)
    title = next((it["text"] for it in items if it["kind"] in
                  ("title", "h1")), "")
    pages = render(items, fn_store, dst, title)
    print(f"تم → {dst}  ({pages} صفحة، {len(fn_store)} حاشية)")


if __name__ == "__main__":
    ensure_fonts()
    pdfmetrics.registerFont(TTFont("Amiri", AMIRI_REG))
    pdfmetrics.registerFont(TTFont("Amiri-Bold", AMIRI_BOLD))
    main()
