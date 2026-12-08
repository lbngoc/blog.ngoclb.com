import { esc, pick } from "./util.js";

export default function figure(ctx) {
  const src = pick(ctx, "src", 0);
  if (!src) throw new Error('figure: thiếu tham số "src"');
  const alt = pick(ctx, "alt") ?? pick(ctx, "caption") ?? pick(ctx, "title") ?? "";
  const caption = pick(ctx, "caption") ?? pick(ctx, "title");
  const link = pick(ctx, "link");
  const cls = pick(ctx, "class");
  const img = `<img src="${esc(src)}" alt="${esc(alt)}">`;
  return (
    `<figure${cls ? ` class="${esc(cls)}"` : ""}>` +
    (link ? `<a href="${esc(link)}">${img}</a>` : img) +
    (caption ? `<figcaption>${esc(caption)}</figcaption>` : "") +
    `</figure>`
  );
}
