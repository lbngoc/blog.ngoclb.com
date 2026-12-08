import { esc, pick } from "./util.js";

export default function codepen(ctx) {
  const id = pick(ctx, "id", 0);
  if (!id) throw new Error('codepen: thiếu tham số "id"');
  const user = pick(ctx, "user", 1) ?? "ngoclb";
  const height = pick(ctx, "height", 2) ?? 500;
  const tab = pick(ctx, "tab", 3) ?? "result";
  const theme = pick(ctx, "theme", 4) ?? 8862;
  const src = `https://codepen.io/${esc(user)}/embed/${esc(id)}?default-tab=${esc(tab)}&amp;theme-id=${esc(theme)}`;
  return (
    `<figure class="embed embed-codepen">` +
    `<iframe loading="lazy" title="CodePen: ${esc(id)} by ${esc(user)}" height="${esc(height)}" style="width:100%" src="${src}" allowfullscreen></iframe>` +
    `<figcaption><a href="https://codepen.io/${esc(user)}/pen/${esc(id)}">See the Pen on CodePen</a></figcaption>` +
    `</figure>`
  );
}
