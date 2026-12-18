// Kích thước ảnh OG của hub (ảnh chân dung đang phục vụ ở about) — chỉ đọc khi SITE=hub; site khác trả null.
import sharp from "sharp";
import profile from "./profile.js";
import { SITES } from "./sites.js";

export default async function hubOgImage() {
  if (process.env.SITE !== "hub" || !profile.avatar) return null;
  const meta = await sharp(`content${profile.avatar}`).metadata();
  return {
    url: `${SITES.about.origin}${profile.avatar}`,
    width: meta.width,
    height: meta.height,
    alt: `Portrait of ${profile.name}`,
  };
}
