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
}

.book .h3 {
  font-size: 1.04em;
  font-weight: bold;
  text-align: right;
  line-height: 1.71;
  margin: 11pt 0 6pt;
  break-after: avoid;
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
  size: A4;
  margin: 2.4cm 2.6cm 2.5cm 2.2cm;
  @bottom-center {
    content: counter(page, arabic-indic);
    font-family: "Amiri", serif;
    font-size: 10pt;
  }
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

function buildBookHtml(items, store) {
  const out = ['<div class="book" lang="ar">'];
  for (const it of items) {
    const body = injectFootnotes(it.text, it.ids, store);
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

function resetPagedState() {
  const p = window.PagedPolyfill;
  if (!p) return;
  if (pagedHookCounts) {
    pagedHookLists().forEach((a, i) => {
      if (i < pagedHookCounts.length && a.length > pagedHookCounts[i]) {
        a.length = pagedHookCounts[i];
      }
    });
    if (p.polisher && typeof p.polisher.destroy === "function") {
      try { p.polisher.destroy(); } catch (e) { /* لا شيء لتنظيفه */ }
    }
  }
}

async function renderBook() {
  const status = document.getElementById("status");
  const pages = document.getElementById("pages");
  const toolbar = document.getElementById("toolbar");

  status.className = "no-print";
  status.innerHTML = '<span class="spinner"></span>جارٍ تجهيز صفحات الكتاب…';

  document.documentElement.style.setProperty("--base", document.getElementById("opt-size").value);
  document.documentElement.style.setProperty("--lh", document.getElementById("opt-lead").value);
  document.title = lastFileBase || "كتاب";

  pages.classList.remove("rendered");
  pages.style.setProperty("--zoom", document.getElementById("opt-zoom").value);
  resetPagedState();

  try {
    await Promise.all([
      document.fonts.load('13.5pt Amiri', "أبجد هوز"),
      document.fonts.load('bold 26pt Amiri', "أبجد هوز"),
      document.fonts.load('9.5pt Amiri', "أبجد هوز"),
    ]);
  } catch (e) { /* المعاينة تعمل حتى لو تأخر تحميل الخط */ }

  const tpl = document.createElement("template");
  tpl.innerHTML = buildBookHtml(lastItems, lastStore);

  const flow = await window.PagedPolyfill.preview(tpl.content, [{ "book.css": BOOK_CSS }], pages);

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
    await renderBook();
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
  for (const id of ["opt-size", "opt-lead"]) {
    document.getElementById(id).addEventListener("change", () => {
      if (lastItems) renderBook();
    });
  }
  document.getElementById("opt-zoom").addEventListener("change", (e) => {
    document.getElementById("pages").style.setProperty("--zoom", e.target.value);
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { parseDocx, buildBookHtml, cleanText, attrNS, childByNS };
}

init();
