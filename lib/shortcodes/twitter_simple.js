import { esc, pick } from "./util.js";

export default function twitter(ctx) {
  const id = pick(ctx, "id", 0);
  if (!id) throw new Error("twitter_simple: thiếu id");
  const user = pick(ctx, "user") ?? "i";
  return (
    `<blockquote class="embed-social embed-twitter"><p>Post on X</p>` +
    `<a href="https://twitter.com/${esc(user)}/status/${esc(id)}">View the post on X</a></blockquote>`
  );
}
