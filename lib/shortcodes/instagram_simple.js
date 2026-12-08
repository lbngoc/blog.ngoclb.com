import { esc, pick } from "./util.js";

export default function instagram(ctx) {
  const id = pick(ctx, "id", 0);
  if (!id) throw new Error("instagram_simple: thiếu id");
  return (
    `<blockquote class="embed-social embed-instagram"><p>Post on Instagram</p>` +
    `<a href="https://www.instagram.com/p/${esc(id)}/">View the post on Instagram</a></blockquote>`
  );
}
