import { esc, pick, cssLength } from "./util.js";

export default function iframe(ctx) {
  const src = pick(ctx, "src", 0);
  if (!src) throw new Error('iframe: thiếu tham số "src"');
  const width = cssLength(pick(ctx, "width", 1), "100%");
  const heightRaw = pick(ctx, "height", 2);
  const auto = heightRaw === undefined || heightRaw === "auto";
  let host = src;
  try {
    host = new URL(src).host;
  } catch {}
  const title = pick(ctx, "title") ?? `Embedded content from ${host}`;
  const style = `width:${esc(width)};${auto ? "" : `height:${esc(cssLength(heightRaw))};`}`;
  const frame = `<iframe src="${esc(src)}" title="${esc(title)}" loading="lazy" allowfullscreen allow="clipboard-write" style="${style}${auto ? "height:100%;" : ""}"></iframe>`;
  return (
    `<figure class="embed embed-iframe">` +
    (auto ? `<div class="aspect-video">${frame}</div>` : frame) +
    `<figcaption><a href="${esc(src)}">Open ${esc(host)}</a></figcaption>` +
    `</figure>`
  );
}
