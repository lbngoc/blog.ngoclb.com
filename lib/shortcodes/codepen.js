import { esc, pick } from "./util.js";

// Facade như video (youtube.js): khung gọn + nút Run; bấm mới nạp iframe ở đúng `height` (Alpine `embedFacade`,
// đọc `data-height`). Bài có hàng chục pen không còn tải hàng chục iframe CodePen lúc đọc. Không JS ⇒ link tới pen.
export default function codepen(ctx) {
  const id = pick(ctx, "id", 0);
  if (!id) throw new Error('codepen: thiếu tham số "id"');
  const user = pick(ctx, "user", 1) ?? "ngoclb";
  const height = pick(ctx, "height", 2) ?? 500;
  const tab = pick(ctx, "tab", 3) ?? "result";
  const theme = pick(ctx, "theme", 4) ?? 8862;
  const src = `https://codepen.io/${esc(user)}/embed/${esc(id)}?default-tab=${esc(tab)}&amp;theme-id=${esc(theme)}`;
  const pen = `https://codepen.io/${esc(user)}/pen/${esc(id)}`;
  const title = `CodePen: ${esc(id)} by ${esc(user)}`;
  return (
    `<figure class="embed embed-codepen">` +
    `<div x-data="embedFacade" data-embed="${src}" data-title="${title}" data-height="${esc(height)}" class="embed-codepen-facade">` +
    `<a href="${pen}" x-on:click.prevent="load">` +
    `<span class="embed-codepen-meta">CodePen · <strong>${esc(id)}</strong> by @${esc(user)}</span>` +
    `<span class="embed-codepen-run"><span aria-hidden="true">▶</span> Run Pen</span></a></div>` +
    `<figcaption><a href="${pen}">See the Pen on CodePen</a></figcaption>` +
    `</figure>`
  );
}
