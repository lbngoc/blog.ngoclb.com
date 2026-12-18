// Thuộc tính cookie `theme` dùng chung 4 site (data-model §6). CHỈ để test đối chiếu 3 nơi cài đặt
// (theme-script.njk, main.js, hub.js) — không nhúng vào output.
export const THEME_COOKIE = {
  name: "theme",
  values: ["light", "dark"],
  maxAge: 31536000,
  attrs: "Path=/; Max-Age=31536000; SameSite=Lax",
  domain: "ngoclb.com",
  hostPattern: "(^|\\.)ngoclb\\.com$",
};
