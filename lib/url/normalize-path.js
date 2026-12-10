// Chuẩn hoá path URL để so khớp: bỏ query/hash, decode percent, gộp `//`, đảm bảo `/` đầu và `/` cuối
// (trừ path có đuôi file như `.xml`).
export function normalizePath(input) {
  let p = String(input ?? "").split(/[?#]/)[0];
  try {
    p = decodeURIComponent(p);
  } catch {}
  p = `/${p}`.replace(/\/{2,}/g, "/");
  const last = p.slice(p.lastIndexOf("/") + 1);
  if (last && !/\.[a-z0-9]+$/i.test(last)) p += "/";
  return p;
}
