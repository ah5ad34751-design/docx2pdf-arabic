"use strict";

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const MARK = "\ue000";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const INLINE_FN = /\(\s*([0-9٠-٩]{1,3})\s*[:：]\s*([^)]*)\)/g;

const BOOK_CSS = `
:root { --base: 13.5pt; --lh: 1.12; }

.book {
  font-family: "Amiri", serif;
  direction: rtl;
  font-size: var(--base);
  color: #111;
}

.book .title {
  font-size: 1.93em;
  font-weight: bold;
  text-align: center;
  line-height: 1.6;
  margin: 6pt 0 10pt;
}

.book .subtitle {
  font-size: 1.11em;
  text-align: center;
  line-height: 1.73;
  margin: 0 0 18pt;
}

.book .h1 {
  font-size: 1.26em;
  font-weight: bold;
  text-align: center;
  line-height: 1.76;
  margin: 22pt 0 10pt;
  break-after: avoid;
  break-inside: avoid;
}
.book .h1::after {
  content: "";
  display: block;
  width: 160pt;
  border-bottom: 0.7pt solid #333;
  margin: 3pt auto 0;
}

.book .h2 {
  font-size: 1.185em;
  font-weight: bold;
  text-align: right;
  line-height: 1.69;
  margin: 15pt 0 8pt;
  break-after: avoid;
  break-inside: avoid;
}

.book .h3 {
  font-size: 1.04em;
  font-weight: bold;
  text-align: right;
  line-height: 1.71;
  margin: 11pt 0 6pt;
  break-after: avoid;
  break-inside: avoid;
}

.book .title,
.book .subtitle {
  break-inside: avoid;
}

.book.chapters-newpage .h1 {
  break-before: page;
}

.book.chapters-newpage .h1:first-child {
  break-before: auto;
}

.book .p, .book .li {
  font-size: 1em;
  text-align: justify;
  line-height: calc(1.85 * var(--lh));
  margin: 0 0 7pt;
  orphans: 2;
  widows: 2;
}

.book .li {
  margin-bottom: 5pt;
  padding-inline-start: 16pt;
  text-indent: -16pt;
  break-inside: avoid;
}

.book .fn {
  float: footnote;
  font-size: 9.5pt;
  line-height: 1.63;
  text-align: right;
  margin: 0;
}

.book .fn::footnote-call {
  content: counter(footnote, arabic-indic);
  font-size: 62%;
  vertical-align: super;
  line-height: 0;
}

.pagedjs_footnote_area .fn::footnote-marker {
  content: counter(footnote-marker, arabic-indic) "\\00A0";
  font-weight: bold;
}

@page {
  size: /*__PAGE_SIZE__*/148mm 210mm;
  margin-top: /*__M_TOP__*/2cm;
  margin-bottom: /*__M_BOTTOM__*/2cm;
  @bottom-center {
    font-family: "Amiri", serif;
    font-size: 10pt;
    color: #111;
  }
}

@page :right {
  margin-top: /*__M_TOP__*/2cm;
  margin-bottom: /*__M_BOTTOM__*/2cm;
  margin-right: /*__M_INNER__*/2.5cm;
  margin-left: /*__M_OUTER__*/1.5cm;
  @top-center {
    font-family: "Amiri", serif;
    font-size: 9pt;
    color: #333;
    direction: rtl;
    border-bottom: 0.5pt solid #b9b2a4;
  }
}

@page :left {
  margin-top: /*__M_TOP__*/2cm;
  margin-bottom: /*__M_BOTTOM__*/2cm;
  margin-left: /*__M_INNER__*/2.5cm;
  margin-right: /*__M_OUTER__*/1.5cm;
  @top-center {
    font-family: "Amiri", serif;
    font-size: 9pt;
    color: #333;
    direction: rtl;
    border-bottom: 0.5pt solid #b9b2a4;
  }
}

@page frontpage {
  @top-center {
    content: none;
    border-bottom: none;
    padding-bottom: 0;
  }
  @bottom-center {
    content: none;
  }
}

.cover, .titlepage, .toc {
  page: frontpage;
  break-after: page;
  font-family: "Amiri", serif;
  direction: rtl;
  font-size: var(--base);
  color: #111;
}

.cover, .titlepage {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  height: /*__COVER_H__*/168mm;
}

.cover-title {
  font-size: 2.1em;
  font-weight: bold;
  line-height: 1.7;
}

.cover-subtitle {
  font-size: 1.25em;
  line-height: 1.9;
  margin-top: 6pt;
}

.cover-meta {
  margin-top: 34pt;
  font-size: 1.05em;
  line-height: 2.1;
}

.titlepage .cover-title { font-size: 1.6em; }
.titlepage .cover-subtitle { font-size: 1.05em; }
.titlepage .cover-meta { margin-top: 22pt; font-size: 0.95em; }

.toc .toc-title {
  font-size: 1.5em;
  font-weight: bold;
  text-align: center;
  line-height: 1.8;
  margin: 0 0 14pt;
}

.toc-row {
  display: flex;
  align-items: baseline;
  gap: 6pt;
  line-height: 2.05;
  break-inside: avoid;
}

.toc-row.lv1 {
  font-weight: bold;
  margin-top: 7pt;
}

.toc-row.lv2 {
  padding-inline-start: 18pt;
}

.toc-row .d {
  flex: 1;
  min-width: 14pt;
  border-bottom: 1pt dotted #777;
  align-self: flex-end;
  margin-bottom: 5pt;
}

.toc-row .n {
  min-width: 3em;
  text-align: left;
}

.pagedjs_footnote_area,
.pagedjs_footnote_content,
.pagedjs_footnote_inner_content {
  direction: rtl;
}

.pagedjs_footnote_content:not(.pagedjs_footnote_empty) {
  border-top: 0.5pt solid #444;
  margin-top: 8pt;
  padding-top: 5pt;
}
`;

const PAGE_SIZES = {
  a5: { w: 148, h: 210, label: "A5" },
  b5: { w: 176, h: 250, label: "B5" },
  a4: { w: 210, h: 297, label: "A4" },
};

function buildBookCss(pg) {
  const coverH = Math.max(30, pg.hmm - (pg.mTop + pg.mBottom) * 10 - 2);
  return BOOK_CSS
    .split("/*__PAGE_SIZE__*/148mm 210mm").join(pg.wmm + "mm " + pg.hmm + "mm")
    .split("/*__COVER_H__*/168mm").join(coverH + "mm")
    .split("/*__M_TOP__*/2cm").join(pg.mTop + "cm")
    .split("/*__M_BOTTOM__*/2cm").join(pg.mBottom + "cm")
    .split("/*__M_INNER__*/2.5cm").join(pg.mInner + "cm")
    .split("/*__M_OUTER__*/1.5cm").join(pg.mOuter + "cm");
}

function numVal(id, min, max, fallback) {
  const v = parseFloat(document.getElementById(id).value);
  if (!isFinite(v)) return fallback;
  return Math.min(max, Math.max(min, v));
}

function readPageSettings() {
  const paper = document.getElementById("opt-paper").value;
  let w, h, label;
  if (paper === "custom") {
    w = numVal("opt-paper-w", 5, 60, 14.8) * 10;
    h = numVal("opt-paper-h", 5, 60, 21) * 10;
    label = "مخصَّص";
  } else {
    const s = PAGE_SIZES[paper] || PAGE_SIZES.a5;
    w = s.w; h = s.h; label = s.label;
  }
  return {
    wmm: w,
    hmm: h,
    label: label,
    mTop: numVal("opt-m-top", 0, 5, 2),
    mBottom: numVal("opt-m-bottom", 0, 5, 2),
    mInner: numVal("opt-m-inner", 0, 5, 2.5),
    mOuter: numVal("opt-m-outer", 0, 5, 1.5),
  };
}

function updatePaperInfo() {
  const el = document.getElementById("paper-info");
  if (!el) return;
  const pg = readPageSettings();
  el.textContent =
    "الورق: " + pg.label + " ‏(" + (pg.wmm / 10) + " × " + (pg.hmm / 10) + " سم)" +
    " — الهوامش: داخلي " + pg.mInner + "، خارجي " + pg.mOuter +
    "، أعلى " + pg.mTop + "، أسفل " + pg.mBottom + " سم";
}

let printSizeEl = null;

function optChecked(id) {
  if (typeof document === "undefined" || !document.getElementById) return false;
  const el = document.getElementById(id);
  return !!(el && el.checked);
}

function fieldVal(id) {
  if (typeof document === "undefined" || !document.getElementById) return "";
  const el = document.getElementById(id);
  return el ? (el.value || "").trim() : "";
}

function readFront() {
  return {
    cover: optChecked("opt-cover"),
    titlepage: optChecked("opt-titlepage"),
    toc: optChecked("opt-toc"),
    author: fieldVal("opt-author"),
    publisher: fieldVal("opt-publisher"),
    year: fieldVal("opt-year"),
  };
}

function frontText(t) {
  return escapeHtml(String(t).split(MARK).join(" ").replace(/\s+/g, " ").trim());
}

function hasTocEntries(items) {
  return items.some((it) => it.kind === "h1" || it.kind === "h2");
}

function buildFrontHtml(items, front, tocNums) {
  const titleItem = items.find((it) => it.kind === "title");
  const subs = items.filter((it) => it.kind === "subtitle");
  const bookTitle = titleItem ? titleItem.text : "";
  const titleHtml = bookTitle ? '<div class="cover-title">' + frontText(bookTitle) + "</div>" : "";
  const subHtml = subs
    .map((s) => '<div class="cover-subtitle">' + frontText(s.text) + "</div>")
    .join("");
  const meta = [];
  if (front.author) meta.push(escapeHtml(front.author));
  if (front.publisher) meta.push(escapeHtml(front.publisher));
  if (front.year) meta.push(escapeHtml(front.year));
  const metaHtml = meta.length
    ? '<div class="cover-meta">' + meta.map((m) => "<div>" + m + "</div>").join("") + "</div>"
    : "";

  let html = "";
  if (front.cover) {
    html += '<section class="cover">' + titleHtml + subHtml + metaHtml + "</section>";
  }
  if (front.titlepage) {
    html += '<section class="titlepage">' + titleHtml + subHtml + metaHtml + "</section>";
  }
  if (front.toc && hasTocEntries(items)) {
    const rows = [];
    let k = 0;
    for (const it of items) {
      if (it.kind !== "h1" && it.kind !== "h2") continue;
      const num = tocNums && tocNums[k] !== undefined ? arNum(tocNums[k]) : "";
      rows.push(
        '<div class="toc-row ' + (it.kind === "h1" ? "lv1" : "lv2") + '">' +
          '<span class="t">' + frontText(it.text) + "</span>" +
          '<span class="d"></span>' +
          '<span class="n">' + num + "</span>" +
        "</div>"
      );
      k++;
    }
    html += '<section class="toc"><div class="toc-title">فهرس المحتويات</div>' + rows.join("\n") + "</section>";
  }
  return html;
}

function ensureDocCss() {
  if (typeof document === "undefined" || document.getElementById("paged-doc-css")) return;
  const st = document.createElement("style");
  st.id = "paged-doc-css";
  st.textContent = [
    "#pages .pagedjs_page .pagedjs_margin-top-center,",
    "#pages .pagedjs_page .pagedjs_margin-bottom-center { visibility: visible !important; }",
    "#pages .pagedjs_page .pagedjs_margin-top-center { grid-column: 1 / -1; grid-row: 1; align-items: flex-end; padding-bottom: 6pt; }",
    "#pages .pagedjs_page.pagedjs_frontpage_page .pagedjs_margin-top-center,",
    "#pages .pagedjs_page.pagedjs_frontpage_page .pagedjs_margin-bottom-center { display: none !important; }",
    "#pages .pagedjs_page.chapter-first .pagedjs_margin-top-center { display: none !important; }",
    "#pages .pagedjs_page.empty-head .pagedjs_margin-top-center { display: none !important; }",
  ].join("\n");
  document.head.appendChild(st);
}

function tagPages(pages, bookTitle) {
  const pageEls = Array.from(pages.querySelectorAll(".pagedjs_page"));
  let bodyStart = -1;
  for (let i = 0; i < pageEls.length; i++) {
    if (pageEls[i].querySelector(".book")) { bodyStart = i; break; }
  }
  const h1s = [];
  for (const h of pages.querySelectorAll(".book .h1")) {
    if (h.hasAttribute("data-split-from")) continue;
    const pe = h.closest(".pagedjs_page");
    if (!pe) continue;
    const book = h.closest(".book");
    const first = book && book.children[0];
    h1s.push({ text: h.textContent, pageIdx: pageEls.indexOf(pe), isTop: first === h });
  }
  let current = "";
  let ptr = 0;
  for (let i = 0; i < pageEls.length; i++) {
    const pg = pageEls[i];
    const book = pg.querySelector(".book");
    if (book && book.querySelector(".h1:not([data-split-from])")) {
      pg.classList.add("chapter-first");
    }
    while (ptr < h1s.length && (h1s[ptr].pageIdx < i || (h1s[ptr].pageIdx === i && h1s[ptr].isTop))) {
      current = h1s[ptr].text;
      ptr++;
    }
    const bc = pg.querySelector(".pagedjs_margin-bottom-center .pagedjs_margin-content");
    if (bc) bc.textContent = bodyStart >= 0 && i >= bodyStart ? arNum(i - bodyStart + 1) : "";
    if (!book || pg.classList.contains("pagedjs_frontpage_page")) continue;
    const mc = pg.querySelector(".pagedjs_margin-top-center");
    if (!mc) continue;
    const isLeft = pg.classList.contains("pagedjs_left_page");
    const text = isLeft ? (bookTitle || "") : current;
    const content = mc.querySelector(".pagedjs_margin-content");
    if (content) content.textContent = text;
    if (text) pg.classList.remove("empty-head");
    else pg.classList.add("empty-head");
  }
}

function computeTocNums(pages) {
  const pageEls = Array.from(pages.querySelectorAll(".pagedjs_page"));
  let bodyStart = -1;
  for (let i = 0; i < pageEls.length; i++) {
    if (pageEls[i].querySelector(".book")) { bodyStart = i; break; }
  }
  if (bodyStart < 0) return null;
  const nums = [];
  for (const h of pages.querySelectorAll(".book .h1, .book .h2")) {
    if (h.hasAttribute("data-split-from")) continue;
    const pe = h.closest(".pagedjs_page");
    const idx = pe ? pageEls.indexOf(pe) : -1;
    if (idx < bodyStart) continue;
    nums.push(idx - bodyStart + 1);
  }
  return nums;
}

function lineBoxes(el, endX) {
  const r = document.createRange();
  r.selectNodeContents(el);
  const rects = Array.from(r.getClientRects());
  const fit = [];
  const over = [];
  for (const rect of rects) {
    if (rect.width <= 0 || rect.height <= 0) continue;
    const t = Math.round(rect.top);
    const arr = rect.left >= endX ? over : fit;
    if (!arr.length || Math.abs(arr[arr.length - 1] - t) > 3) arr.push(t);
  }
  return { fit, over };
}

function lineStartOffset(el, top, endX) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const len = n.textContent.length;
    if (!len || !n.textContent.trim()) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const rects = Array.from(r.getClientRects());
    if (!rects.some((rect) => rect.height > 0 && rect.left < endX && Math.abs(Math.round(rect.top) - top) <= 3)) continue;
    let lo = 0;
    let hi = len - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const cr = document.createRange();
      cr.setStart(n, mid);
      cr.setEnd(n, Math.min(len, mid + 1));
      const b = cr.getBoundingClientRect();
      const t = b.height > 0 ? Math.round(b.top) : -9999;
      if (t > top - 3) {
        ans = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    if (ans >= 0) return { node: n, offset: ans };
  }
  return null;
}

class BookBreaks {
  constructor(chunker, polisher, caller) {
    if (chunker && chunker.hooks && chunker.hooks.onOverflow) {
      chunker.hooks.onOverflow.register(this.onOverflow.bind(this));
    }
  }

  onOverflow(overflow, rendered, bounds, layout) {
    if (!overflow || !overflow.startContainer) return undefined;
    const vEnd = Math.round(bounds.bottom);
    const endX = Math.round(bounds.right + ((layout && layout.gap) || 0));
    let startEl = overflow.startContainer;
    const fromText = startEl.nodeType === 3;
    if (fromText) startEl = startEl.parentElement;
    if (!startEl || !startEl.closest) return undefined;
    if (startEl.closest(".pagedjs_footnote_area")) return undefined;

    let block = startEl.closest(".p, .li, .h1, .h2, .h3");
    if (!block && !fromText && startEl.nodeType === 1) {
      const t = startEl.childNodes[overflow.startOffset];
      if (t && t.closest) block = t.closest(".p, .li, .h1, .h2, .h3");
    }
    if (!block) return undefined;

    const isHead = (el) =>
      el.classList.contains("h1") || el.classList.contains("h2") || el.classList.contains("h3");

    const rangeFrom = (startNode) => {
      const r = document.createRange();
      r.selectNode(startNode);
      r.setEndAfter(rendered.lastChild);
      return r;
    };

    const chainStart = () => {
      let start = null;
      let cur = block;
      while (cur) {
        const prev = cur.previousElementSibling;
        if (prev && isHead(prev)) {
          start = prev;
          cur = prev;
        } else {
          break;
        }
      }
      return start;
    };

    const straddlePrev = () => {
      const prev = block.previousElementSibling;
      if (!prev) return null;
      const avoid = prev.classList.contains("li") || isHead(prev) ||
        window.getComputedStyle(prev).breakInside === "avoid";
      if (!avoid) return null;
      const pr = prev.getBoundingClientRect();
      if (Math.round(pr.top) < vEnd && Math.round(pr.bottom) > vEnd) {
        return rangeFrom(prev);
      }
      return null;
    };

    const moveWhole = () => {
      const cs = chainStart();
      if (cs) return rangeFrom(cs);
      if (!block.previousElementSibling) return null;
      return rangeFrom(block);
    };

    if (block.classList.contains("li")) {
      return undefined;
    }

    if (!fromText) {
      const cs = chainStart();
      if (cs) return rangeFrom(cs);
      const sp = straddlePrev();
      return sp || undefined;
    }

    const lines = lineBoxes(block, endX);
    const above = lines.fit;
    const below = lines.over;
    if (below.length <= 0) return undefined;
    if (above.length < 2) { const mw = moveWhole(); return mw || undefined; }
    if (below.length === 1) {
      if (above.length - 1 < 2) { const mw = moveWhole(); return mw || undefined; }
      const pos = lineStartOffset(block, above[above.length - 1], endX);
      if (pos) {
        const r = document.createRange();
        r.setStart(pos.node, pos.offset);
        r.setEndAfter(rendered.lastChild);
        return r;
      }
    }
    return undefined;
  }
}

let bookBreaksRegistered = false;

function registerBookBreaks() {
  if (bookBreaksRegistered || typeof window === "undefined" || !window.PagedPolyfill) return;
  bookBreaksRegistered = true;
  window.PagedPolyfill.registerHandlers(BookBreaks);
}

function setPrintSize(wmm, hmm) {
  if (!printSizeEl) {
    printSizeEl = document.createElement("style");
    document.head.appendChild(printSizeEl);
  }
  printSizeEl.textContent =
    "@media print { @page { size: " + wmm + "mm " + hmm + "mm; margin: 0; } }";
}

let lastItems = null;
let lastStore = null;
let lastFileBase = "";

function arNum(n) {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[d]);
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanText(t) {
  return t
    .replace(/\u2060/g, "")
    .replace(/\u25cf/g, "\u2022")
    .replace(/[\t\n]/g, " ")
    .replace(/[ \u00a0]+/g, " ")
    .trim();
}

function attrNS(el, name, fallbackName) {
  let v = null;
  try { v = el.getAttributeNS(W_NS, name); } catch (e) { v = null; }
  if (v === null && fallbackName) v = el.getAttribute(fallbackName);
  return v;
}

function local(el) {
  const n = el.localName || el.nodeName || "";
  return n.replace(/^.*:/, "");
}

function childByNS(el, name) {
  for (const c of el.children) {
    if (local(c) === name) return c;
  }
  return null;
}

function tagsByNS(root, name) {
  let list = [];
  try {
    list = Array.from(root.getElementsByTagNameNS(W_NS, name));
  } catch (e) {
    list = [];
  }
  if (!list.length) {
    list = Array.from(root.getElementsByTagName("w:" + name));
  }
  return list;
}

function parseStyles(stylesXml) {
  const map = {};
  if (!stylesXml) return map;
  const doc = new DOMParser().parseFromString(stylesXml, "application/xml");
  for (const st of tagsByNS(doc, "style")) {
    const id = attrNS(st, "styleId", "w:styleId");
    const nameEl = childByNS(st, "name");
    if (id && nameEl) {
      map[id] = attrNS(nameEl, "val", "w:val") || "";
    }
  }
  return map;
}

function parseFootnotes(footnotesXml) {
  const map = {};
  if (!footnotesXml) return map;
  const doc = new DOMParser().parseFromString(footnotesXml, "application/xml");
  for (const fn of tagsByNS(doc, "footnote")) {
    const fid = attrNS(fn, "id", "w:id");
    const type = attrNS(fn, "type", "w:type");
    if (fid === null || fid === "-1" || fid === "0") continue;
    if (type === "separator" || type === "continuationSeparator") continue;
    let txt = "";
    for (const t of tagsByNS(fn, "t")) {
      txt += t.textContent || "";
    }
    txt = txt.trim();
    if (txt) map[fid] = txt;
  }
  return map;
}

function paragraphParts(p, realFns, store, counterRef) {
  const parts = [];
  const ids = [];
  (function walk(node) {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        parts.push(child.data || "");
      } else if (child.nodeType === 1) {
        const tag = local(child);
        if (tag === "t") {
          parts.push(child.textContent || "");
        } else if (tag === "tab") {
          parts.push("\t");
        } else if (tag === "br") {
          parts.push("\n");
        } else if (tag === "footnoteReference") {
          const fid = attrNS(child, "id", "w:id");
          if (fid !== null && realFns[fid]) {
            counterRef.n += 1;
            store[String(counterRef.n)] = realFns[fid];
            ids.push(String(counterRef.n));
          }
          parts.push(MARK);
        } else {
          walk(child);
        }
      }
    }
  })(p);
  return { raw: parts.join(""), ids };
}

function paraStyleName(p, stylesMap) {
  const pPr = childByNS(p, "pPr");
  const ps = pPr ? childByNS(pPr, "pStyle") : null;
  if (!ps) return "";
  const id = attrNS(ps, "val", "w:val") || "";
  let name = stylesMap[id] || id;
  const m = name.match(/^heading (\d+)$/i);
  if (m) name = "Heading " + m[1];
  return name;
}

async function parseDocx(zip) {
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("هذا الملف ليس ملف وورد بصيغة .docx");
  }
  const readOpt = async (name) => {
    const f = zip.file(name);
    return f ? await f.async("string") : null;
  };
  const stylesMap = parseStyles(await readOpt("word/styles.xml"));
  const realFns = parseFootnotes(await readOpt("word/footnotes.xml"));
  const doc = new DOMParser().parseFromString(await docFile.async("string"), "application/xml");
  const body =
    doc.getElementsByTagNameNS(W_NS, "body")[0] ||
    doc.getElementsByTagName("w:body")[0];
  if (!body) {
    throw new Error("تعذّر قراءة محتوى المستند");
  }

  const paras = [];
  for (const child of body.children) {
    const tag = local(child);
    if (tag === "p") {
      paras.push(child);
    } else if (tag === "tbl") {
      for (const p of tagsByNS(child, "p")) {
        paras.push(p);
      }
    }
  }

  const store = {};
  const counterRef = { n: 0 };
  const items = [];
  let prevKind = null;

  for (const p of paras) {
    const { raw: raw0, ids } = paragraphParts(p, realFns, store, counterRef);

    const inlineFns = [];
    const raw = raw0.replace(INLINE_FN, (m, num, txt) => {
      inlineFns.push(txt.trim());
      return MARK;
    });
    for (const f of inlineFns) {
      counterRef.n += 1;
      store[String(counterRef.n)] = f;
      ids.push(String(counterRef.n));
    }

    const style = paraStyleName(p, stylesMap);
    const sl = style.toLowerCase().replace(/ /g, "");
    let kind;
    if (style === "Cover Title" || style === "Title") {
      kind = "title";
    } else if (style === "Subtitle") {
      kind = "subtitle";
    } else if (style === "Heading 1") {
      kind = "h1";
    } else if (style === "Heading 2") {
      kind = "h2";
    } else if (style === "Run-in Head" || sl.startsWith("heading")) {
      kind = "h3";
    } else if (prevKind === "title" && raw.trim()) {
      kind = "subtitle";
    } else {
      kind = raw.trim().startsWith("\u2022") ? "li" : "p";
    }
    prevKind = raw.trim() ? kind : prevKind;

    const text = cleanText(raw);
    if (!text) continue;
    items.push({ kind, text, ids });
  }

  const titleItem = items.find((it) => it.kind === "title" || it.kind === "h1");
  return { items, store, title: titleItem ? titleItem.text : "مستند" };
}

function injectFootnotes(text, ids, store) {
  if (!ids.length) return escapeHtml(text);
  const segs = text.split(MARK);
  let out = "";
  for (let i = 0; i < segs.length; i++) {
    out += escapeHtml(segs[i]);
    if (i < segs.length - 1) {
      const id = ids[i];
      const fnText = id !== undefined ? (store[id] || "") : "";
      out += '<span class="fn">' + escapeHtml(fnText) + "</span>";
    }
  }
  return out;
}

const KIND_TAG = {
  title: "div",
  subtitle: "div",
  h1: "h1",
  h2: "h2",
  h3: "h3",
  p: "p",
  li: "p",
};
const KIND_CLASS = {
  title: "title",
  subtitle: "subtitle",
  h1: "h1",
  h2: "h2",
  h3: "h3",
  p: "p",
  li: "li",
};

function buildBookHtml(items, store, opts) {
  opts = opts || {};
  const newPage = optChecked("opt-chapter-page");
  const hindi = optChecked("opt-hindi-digits");
  const skipTitle = !!opts.skipTitle;
  const out = ['<div class="book' + (newPage ? " chapters-newpage" : "") + '" lang="ar">'];
  for (const it of items) {
    if (skipTitle && (it.kind === "title" || it.kind === "subtitle")) continue;
    let body = injectFootnotes(it.text, it.ids, store);
    if (hindi) body = body.replace(/[0-9]/g, (d) => AR_DIGITS[+d]);
    out.push(
      "<" + KIND_TAG[it.kind] + ' class="' + KIND_CLASS[it.kind] + '">' +
        body + "</" + KIND_TAG[it.kind] + ">"
    );
  }
  out.push("</div>");
  return out.join("\n");
}

let pagedHookCounts = null;

function pagedHookLists() {
  const p = window.PagedPolyfill;
  if (!p) return [];
  const groups = [p.hooks, p.chunker && p.chunker.hooks, p.polisher && p.polisher.hooks];
  const lists = [];
  for (const g of groups) {
    if (!g) continue;
    for (const k in g) {
      const h = g[k];
      if (h && Array.isArray(h.hooks)) lists.push(h.hooks);
    }
  }
  return lists;
}

function resetPagedState(counts) {
  const p = window.PagedPolyfill;
  if (!p) return;
  const c = counts || pagedHookCounts;
  if (c) {
    pagedHookLists().forEach((a, i) => {
      if (i < c.length && a.length > c[i]) {
        a.length = c[i];
      }
    });
    if (p.polisher && typeof p.polisher.destroy === "function") {
      try { p.polisher.destroy(); } catch (e) { /* لا شيء لتنظيفه */ }
    }
  }
}

async function runPreview(html, pg, pages) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  return await window.PagedPolyfill.preview(tpl.content, [{ "book.css": buildBookCss(pg) }], pages);
}

let renderChain = Promise.resolve();

function scheduleRender() {
  renderChain = renderChain
    .then(() => renderBook())
    .catch((e) => console.error(e));
  return renderChain;
}

async function renderBook() {
  const status = document.getElementById("status");
  const pages = document.getElementById("pages");
  const toolbar = document.getElementById("toolbar");

  status.className = "no-print";
  status.innerHTML = '<span class="spinner"></span>جارٍ تجهيز صفحات الكتاب…';

  const pg = readPageSettings();

  document.documentElement.style.setProperty("--base", document.getElementById("opt-size").value);
  document.documentElement.style.setProperty("--lh", document.getElementById("opt-lead").value);
  document.title = lastFileBase || "كتاب";

  pages.classList.remove("rendered");
  pages.style.setProperty("--zoom", document.getElementById("opt-zoom").value);
  pages.style.setProperty("--page-h", pg.hmm + "mm");
  setPrintSize(pg.wmm, pg.hmm);
  resetPagedState();

  try {
    await Promise.all([
      document.fonts.load('13.5pt Amiri', "أبجد هوز"),
      document.fonts.load('bold 26pt Amiri', "أبجد هوز"),
      document.fonts.load('9.5pt Amiri', "أبجد هوز"),
    ]);
  } catch (e) { /* المعاينة تعمل حتى لو تأخر تحميل الخط */ }

  const front = readFront();
  const skipTitle = front.cover || front.titlepage;
  const bookHtml = buildBookHtml(lastItems, lastStore, { skipTitle });
  const titleItem = lastItems.find((it) => it.kind === "title");
  const bookTitle = titleItem ? titleItem.text.replace(/\s+/g, " ").trim() : "";

  const baseline = pagedHookLists().map((a) => a.length);
  let flow = null;
  const useToc = front.toc && hasTocEntries(lastItems);
  const passes = useToc ? 3 : 1;
  let nums = null;
  for (let pass = 0; pass < passes; pass++) {
    if (pass > 0) {
      resetPagedState(baseline);
      status.innerHTML = '<span class="spinner"></span>جارٍ ترقيم الفهرس…';
    }
    flow = await runPreview(buildFrontHtml(lastItems, front, nums) + bookHtml, pg, pages);
    tagPages(pages, bookTitle);
    if (!useToc) break;
    const next = computeTocNums(pages);
    if (!next) break;
    const same = nums && next.length === nums.length && next.every((v, i) => v === nums[i]);
    if (same) break;
    nums = next;
  }

  pagedHookCounts = pagedHookLists().map((a) => a.length);
  pages.classList.add("rendered");

  const n = flow.pages.length;
  document.getElementById("pagecount").textContent =
    "عدد الصفحات: " + arNum(n) + " صفحة";
  status.textContent = "";
  toolbar.hidden = false;
}

async function convertFile(file) {
  const status = document.getElementById("status");
  const toolbar = document.getElementById("toolbar");
  toolbar.hidden = true;

  if (!/\.docx$/i.test(file.name)) {
    status.className = "no-print error";
    status.textContent = "الرجاء اختيار ملف وورد بصيغة .docx (افتح الملف في وورد واحفظه باسم: مستند Word ‏(*.docx))";
    return;
  }

  status.className = "no-print";
  status.innerHTML = '<span class="spinner"></span>جارٍ قراءة الملف…';

  try {
    const zip = await JSZip.loadAsync(file);
    const { items, store } = await parseDocx(zip);
    if (!items.length) {
      throw new Error("لم يُعثر على نص في هذا الملف");
    }
    lastItems = items;
    lastStore = store;
    lastFileBase = file.name.replace(/\.docx$/i, "");
    document.getElementById("fname").textContent = "الملف: " + file.name;
    await scheduleRender();
    status.className = "no-print";
    status.textContent = "";
  } catch (err) {
    console.error(err);
    status.className = "no-print error";
    status.textContent =
      "حدث خطأ أثناء المعالجة: " + (err && err.message ? err.message : err);
  }
}

function init() {
  if (typeof document === "undefined") return;
  registerBookBreaks();

  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");

  dropzone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    if (fileInput.files && fileInput.files[0]) {
      convertFile(fileInput.files[0]);
    }
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      convertFile(e.dataTransfer.files[0]);
    }
  });

  document.getElementById("btn-print").addEventListener("click", () => window.print());
  document.getElementById("btn-new").addEventListener("click", () => {
    document.getElementById("toolbar").hidden = true;
    const pages = document.getElementById("pages");
    pages.classList.remove("rendered");
    if (window.PagedPolyfill && window.PagedPolyfill.chunker) {
      window.PagedPolyfill.chunker.removePages();
    } else {
      pages.innerHTML = "";
    }
    document.getElementById("fname").textContent = "";
    fileInput.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  ensureDocCss();
  for (const id of ["opt-size", "opt-lead", "opt-chapter-page", "opt-hindi-digits", "opt-cover", "opt-titlepage", "opt-toc"]) {
    document.getElementById(id).addEventListener("change", () => {
      if (lastItems) scheduleRender();
    });
  }
  for (const id of ["opt-author", "opt-publisher", "opt-year"]) {
    document.getElementById(id).addEventListener("change", () => {
      if (lastItems) scheduleRender();
    });
  }
  document.getElementById("opt-paper").addEventListener("change", () => {
    document.getElementById("paper-custom").hidden =
      document.getElementById("opt-paper").value !== "custom";
    updatePaperInfo();
    if (lastItems) scheduleRender();
  });
  for (const id of ["opt-paper-w", "opt-paper-h", "opt-m-inner", "opt-m-outer", "opt-m-top", "opt-m-bottom"]) {
    document.getElementById(id).addEventListener("change", () => {
      updatePaperInfo();
      if (lastItems) scheduleRender();
    });
  }
  updatePaperInfo();
  document.getElementById("opt-zoom").addEventListener("change", (e) => {
    document.getElementById("pages").style.setProperty("--zoom", e.target.value);
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { parseDocx, buildBookHtml, cleanText, attrNS, childByNS };
}

init();
