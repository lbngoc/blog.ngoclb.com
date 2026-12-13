// CV PDF sinh lúc build từ chính profile + phần giới thiệu của trang about (nội dung luôn khớp trang).
// pdfkit là JS thuần (không cần trình duyệt) ⇒ chạy được trên build image Cloudflare Pages.
import PDFDocument from "pdfkit";
import { join } from "node:path";

const stripMd = (md) =>
  String(md ?? "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>]/g, "")
    .trim();

const period = (e) => `${e.start} –${e.end ? ` ${e.end}` : e.current ? " Present" : ""}`;

/**
 * Cấu trúc nội dung CV (đã bỏ mục rỗng) — tách riêng để test đọc được chữ (PDF nhúng font ⇒ glyph id, không đọc được text).
 * @returns {{ heading?: string, lines: { text: string, style?: "title"|"sub"|"bold"|"body"|"small" }[] }[]}
 */
export function cvSections(profile, introText = "") {
  const sections = [];
  sections.push({
    lines: [
      { text: profile.name, style: "title" },
      { text: profile.role, style: "sub" },
      { text: profile.tagline, style: "body" },
      { text: [profile.location, profile.email, ...(profile.social ?? []).map((s) => s.url)].filter(Boolean).join("  ·  "), style: "small" },
    ],
  });
  const intro = introText
    .split(/\n\s*\n/)
    .map(stripMd)
    .filter(Boolean);
  if (intro.length) sections.push({ heading: "About", lines: intro.map((text) => ({ text, style: "body" })) });
  if (profile.experience?.length) {
    sections.push({
      heading: "Experience",
      lines: profile.experience.flatMap((e) => [
        { text: `${e.role} · ${e.org}`, style: "bold" },
        { text: period(e), style: "small" },
        ...(e.summary ? [{ text: e.summary, style: "body" }] : []),
      ]),
    });
  }
  const skills = (profile.skills ?? []).filter((g) => g.items?.length);
  if (skills.length) sections.push({ heading: "Skills", lines: skills.map((g) => ({ text: `${g.group}: ${g.items.join(", ")}`, style: "body" })) });
  if (profile.education?.length) {
    sections.push({
      heading: "Education",
      lines: profile.education.map((e) => ({ text: `${period(e)} · ${e.school}${e.degree ? ` — ${e.degree}` : ""}`, style: "body" })),
    });
  }
  return sections;
}

const STYLES = {
  title: { font: "bold", size: 24, gap: 2 },
  sub: { font: "bold", size: 13, gap: 2 },
  bold: { font: "bold", size: 11, gap: 0 },
  body: { font: "regular", size: 10.5, gap: 4 },
  small: { font: "regular", size: 9, gap: 6 },
};

/** @returns {Promise<Buffer>} PDF A4 */
export function buildCv(profile, introText, { fontDir = "assets/fonts", compress = true } = {}) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50,
    compress,
    info: { Title: `${profile.name} — CV`, Author: profile.name },
  });
  doc.registerFont("regular", join(fontDir, "BeVietnamPro-Regular.ttf"));
  doc.registerFont("bold", join(fontDir, "BeVietnamPro-SemiBold.ttf"));
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  for (const section of cvSections(profile, introText)) {
    if (section.heading) {
      doc.moveDown(0.8);
      doc.font("bold").fontSize(12).fillColor("#1d63d1").text(section.heading.toUpperCase());
      doc.moveDown(0.3);
    }
    for (const line of section.lines) {
      const st = STYLES[line.style ?? "body"];
      doc.font(st.font).fontSize(st.size).fillColor("#18181b").text(line.text, { lineGap: 1.5 });
      if (st.gap) doc.moveDown(st.gap / 10);
    }
  }
  doc.end();
  return done;
}
