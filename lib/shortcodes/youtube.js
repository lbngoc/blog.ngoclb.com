import { esc, pick } from "./util.js";

// Facade: ảnh + nút play; bấm mới nạp iframe (Alpine `embedFacade`). Không JS ⇒ link vẫn dùng được.
function facade({ provider, id, watchUrl, embedUrl, thumb, title }) {
  const poster = thumb
    ? `<img src="${esc(thumb)}" alt="" loading="lazy" decoding="async" width="480" height="360">`
    : `<span class="embed-video-title">${esc(title)}</span>`;
  return (
    `<div x-data="embedFacade" data-embed="${esc(embedUrl)}" data-title="${esc(title)}" class="embed embed-video embed-${provider} aspect-video">` +
    `<a href="${esc(watchUrl)}" x-on:click.prevent="load" aria-label="Play video: ${esc(title)}">${poster}` +
    `<span class="embed-play" aria-hidden="true">▶</span></a></div>`
  );
}

export default function youtube(ctx) {
  const id = pick(ctx, "id", 0);
  if (!id) throw new Error('youtube: thiếu id');
  return facade({
    provider: "youtube",
    id,
    title: pick(ctx, "title") ?? "YouTube video",
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
    thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  });
}

export function vimeo(ctx) {
  const id = pick(ctx, "id", 0);
  if (!id) throw new Error('vimeo_simple: thiếu id');
  return facade({
    provider: "vimeo",
    id,
    title: pick(ctx, "title") ?? "Vimeo video",
    watchUrl: `https://vimeo.com/${id}`,
    embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
  });
}
