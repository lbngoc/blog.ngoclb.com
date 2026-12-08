#!/usr/bin/env node
// Migrate nội dung từ repo Hugo cũ (chỉ đọc) sang content/. Chạy lại được.
import {
  readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync, rmSync, copyFileSync, lstatSync,
} from "node:fs";
import { join, relative, dirname, basename } from "node:path";
import { dump } from "js-yaml";
import { splitFrontMatter, rawDateOf } from "../lib/front-matter.js";
import { isDroppedStatic } from "../lib/hugo-static.js";
import { hugoUrlize } from "../lib/url/hugo-urlize.js";

const argv = process.argv.slice(2);
const src = argv[argv.indexOf("--src") + 1];
if (!src || !existsSync(src)) {
  console.error("Usage: migrate-hugo.mjs --src <hugo-repo>");
  process.exit(1);
}
const inventory = JSON.parse(readFileSync("legacy/url-inventory.json", "utf8"));
const known = new Set(inventory.map((i) => i.path));

const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/gi;
const LETTER = /\p{L}/gu;
const DEST = ["posts", "projects", "pages", "terms", "images", "static"].map((d) => join("content", d));

const skipName = (n) => n === ".DS_Store" || n === ".obsidian";
function walk(dir, skip = () => false) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (skipName(name)) continue;
    const p = join(dir, name);
    if (skip(p, name)) continue;
    if (lstatSync(p).isSymbolicLink() && !existsSync(p)) continue;
    if (statSync(p).isDirectory()) out.push(...walk(p, skip));
    else out.push(p);
  }
  return out;
}
const copy = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
};

const toPlain = (v) => {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(toPlain);
  if (v && typeof v === "object") {
    if (typeof v.toISOString === "function") return String(v);
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toPlain(x)]));
  }
  return v;
};

function serialize(data, body) {
  return `---\n${dump(toPlain(data), { lineWidth: -1, noRefs: true, quotingType: '"' })}---\n${body}`;
}

function convert(file, extra = {}) {
  const text = readFileSync(file, "utf8");
  const { data, body } = splitFrontMatter(text);
  const out = { ...data };
  // `aliases` là khoá Hugo thật; `alias` (số ít) Hugo bỏ qua — chỉ giữ giá trị chưa có trong `aliases`, dạng tuyệt đối từ gốc site.
  const real = [].concat(out.aliases ?? []);
  const extraAliases = [].concat(out.alias ?? []).filter((a) => !real.includes(a)).map((a) => (a.startsWith("/") ? a : `/${a}`));
  const aliases = [...new Set([...real, ...extraAliases])];
  delete out.alias;
  if (aliases.length) out.aliases = aliases;
  else delete out.aliases;
  const raw = rawDateOf(text);
  if (raw) out.date = raw;
  Object.assign(out, extra);
  return { data: out, body, text };
}

// `images` trỏ file không có trong nguồn (gõ nhầm `-`/`_`) ⇒ sửa theo file thật; không sửa được ⇒ cảnh báo.
const fixedImages = [];
function fixImageRefs(data, title, bundleDir) {
  if (!Array.isArray(data.images)) return;
  data.images = data.images.map((img) => {
    if (/^https?:\/\//.test(img)) return img;
    const exists = (p) => existsSync(join(src, "content/images", p)) || (bundleDir && existsSync(join(bundleDir, p)));
    if (exists(img)) return img;
    const dir = dirname(join(src, "content/images", img));
    const norm = (n) => n.replace(/[-_]/g, "").toLowerCase();
    const hit = existsSync(dir) ? readdirSync(dir).find((f) => norm(f) === norm(basename(img))) : null;
    if (hit) {
      const alt = join(dirname(img), hit).split("\\").join("/");
      fixedImages.push(`${title}: ${img} → ${alt}`);
      return alt;
    }
    console.warn(`⚠ ảnh không có trong nguồn: ${img} (${title})`);
    return img;
  });
}

// `![](https://host/<tên-file>)` mà <tên-file> là file có sẵn trong thư mục bài (Obsidian tự gắn host nhầm) ⇒ trỏ về file đó.
const fixedLinks = [];
function fixBundleImageLinks(body, bundleDir, title) {
  if (!bundleDir) return body;
  return body.replace(/(!\[[^\]]*\]\()https?:\/\/[^/\s)]+\/([^/\s)]+)(\))/g, (all, a, name, c) => {
    let decoded = name;
    try {
      decoded = decodeURIComponent(name);
    } catch {}
    if (!existsSync(join(bundleDir, decoded))) return all;
    fixedLinks.push(`${title}: ${name}`);
    return `${a}${name}${c}`;
  });
}

const viRatio = (s) => {
  const letters = s.match(LETTER)?.length || 0;
  return letters ? (s.match(VI)?.length || 0) / letters : 0;
};

let mismatches = 0;
const viList = [];
const report = { posts: 0, drafts: 0, projects: 0, pages: 0, terms: 0, images: 0, static: 0 };

// Xoá nội dung cũ nhưng giữ file dữ liệu viết tay `*.11tydata.js`.
function clean(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name.endsWith(".11tydata.js")) continue;
    rmSync(p, { recursive: true, force: true });
  }
}
for (const d of DEST) clean(d);

// (a) bài viết
const postDir = join(src, "content/post");
for (const name of readdirSync(postDir)) {
  if (name === "_index.md" || skipName(name)) continue;
  const p = join(postDir, name);
  const isBundle = statSync(p).isDirectory();
  const file = isBundle ? join(p, "index.md") : p;
  if (!file.endsWith(".md") || !existsSync(file)) continue;
  const text0 = readFileSync(file, "utf8");
  const { data: fm } = splitFrontMatter(text0);
  const raw = rawDateOf(text0);
  const slug = hugoUrlize(fm.slug || fm.title || "");
  const ym = /^(\d{4})-(\d{2})/.exec(raw || "");
  const url = ym ? `/${ym[1]}/${ym[2]}/${slug}/` : null;
  const draft = fm.draft === true;
  if (!draft && !(url && known.has(url))) {
    console.error(`URL mismatch ${relative(src, file)} → ${url}`);
    mismatches++;
    continue;
  }
  const { data, body: rawBody } = convert(file, { slug });
  const body = fixBundleImageLinks(rawBody, isBundle ? p : null, data.title);
  fixImageRefs(data, data.title, isBundle ? p : null);
  const vi = viRatio(`${data.title ?? ""} ${body}`) > 0.03;
  if (vi) {
    data.lang = "vi";
    viList.push(relative(src, file));
  }
  const dest = join("content/posts", isBundle ? name : name);
  if (isBundle) {
    for (const f of walk(p)) {
      const rel = relative(p, f);
      if (rel === "index.md") continue;
      copy(f, join(dest, rel));
    }
    mkdirSync(dest, { recursive: true });
    writeFileSync(join(dest, "index.md"), serialize(data, body));
  } else {
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, serialize(data, body));
  }
  report[draft ? "drafts" : "posts"]++;
}

// (b) project
const projDir = join(src, "content/project");
for (const name of readdirSync(projDir)) {
  if (name === "_index.md" || !name.endsWith(".md")) continue;
  const file = join(projDir, name);
  const { data: fm } = splitFrontMatter(readFileSync(file, "utf8"));
  const slug = hugoUrlize(fm.slug || fm.title || "");
  if (fm.draft !== true && !known.has(`/project/${slug}/`)) {
    console.error(`URL mismatch ${relative(src, file)} → /project/${slug}/`);
    mismatches++;
    continue;
  }
  const { data, body } = convert(file, { slug });
  fixImageRefs(data, data.title, null);
  mkdirSync("content/projects", { recursive: true });
  writeFileSync(join("content/projects", name), serialize(data, body));
  report.projects++;
}

// (c) about
{
  const { data, body } = convert(join(src, "content/about.md"));
  mkdirSync("content/pages", { recursive: true });
  writeFileSync("content/pages/about.md", serialize(data, body));
  report.pages++;
}

// (d) term
const termSources = [
  ["tags", join(src, "content/tags")],
  ["categories", join(src, "content/categories")],
  ["authors", join(src, "content/authors")],
];
for (const [tax, dir] of termSources) {
  if (!existsSync(dir)) continue;
  for (const term of readdirSync(dir)) {
    const f = join(dir, term, "_index.md");
    if (!existsSync(f)) continue;
    const { data, body } = convert(f);
    mkdirSync(join("content/terms", tax), { recursive: true });
    writeFileSync(join("content/terms", tax, `${term}.md`), serialize(data, body));
    report.terms++;
  }
}

// (e) ảnh + static
for (const f of walk(join(src, "content/images"))) {
  copy(f, join("content/images", relative(join(src, "content/images"), f)));
  report.images++;
}
const staticRoots = [
  [join(src, "static"), () => false],
  [join(src, "themes/hugo-theme-chunky-poster/static"), (p, n) => n === "dist"],
];
for (const [root, skip] of staticRoots) {
  for (const f of walk(root, skip)) {
    const rel = relative(root, f);
    if (isDroppedStatic(rel)) continue;
    copy(f, join("content/static", rel));
    report.static++;
  }
}

console.log(
  `posts: ${report.posts + report.drafts} (${report.posts} public, ${report.drafts} draft) · projects: ${report.projects} · pages: ${report.pages} · terms: ${report.terms} · images: ${report.images} · static: ${report.static} · lang=vi: ${viList.length}`,
);
if (fixedLinks.length) console.log(`image links fixed:\n  ${fixedLinks.join("\n  ")}`);
if (fixedImages.length) console.log(`images fixed:\n  ${fixedImages.join("\n  ")}`);
if (viList.length) console.log(`lang=vi:\n  ${viList.join("\n  ")}`);
if (mismatches) {
  console.error(`${mismatches} URL mismatch`);
  process.exit(1);
}
