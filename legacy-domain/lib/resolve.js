// Quyết định redirect cho domain cũ ngoclb.com / www.ngoclb.com (url-contract §4): luôn đúng 1 bước.
export const BLOG_ORIGIN = "https://blog.ngoclb.com";

const noSlash = (p) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);

function matchLegacy(path, rule) {
  const from = rule.from;
  if (from.endsWith("/*")) {
    const prefix = from.slice(0, -1); // giữ `/` cuối
    return path.startsWith(prefix) ? path.slice(prefix.length) : null;
  }
  return noSlash(path) === noSlash(from) ? "" : null;
}

// `/:section/index.xml` ⇒ regex; mỗi `:name` khớp đúng 1 segment.
function matchPlaceholder(path, from) {
  const re = new RegExp("^" + from.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/:[A-Za-z_]\w*/g, "[^/]+") + "/?$");
  return re.test(path);
}

function withQuery(target, search) {
  if (!search) return target;
  return target + (target.includes("?") ? "&" : "?") + search.slice(1);
}

/**
 * @param url     đường dẫn (+query) hoặc URL đầy đủ của request
 * @param rules   { legacy: [{from,to,status,external}], aliases: [{from,to}] }
 * @returns       { status, location }
 */
export function resolve(url, { legacy = [], aliases = [] }) {
  const u = new URL(url, "https://ngoclb.com");
  const path = u.pathname;

  for (const rule of legacy) {
    const splat = matchLegacy(path, rule);
    if (splat === null) continue;
    if (rule.external) {
      const target = rule.to.replace(":splat", splat);
      return { status: rule.status, location: withQuery(target, u.search) };
    }
    return { status: 301, location: withQuery(BLOG_ORIGIN + rule.to, u.search) };
  }

  const alias = aliases.find((a) =>
    a.from.includes(":") ? matchPlaceholder(path, a.from) : noSlash(a.from) === noSlash(path),
  );
  if (alias) return { status: 301, location: withQuery(BLOG_ORIGIN + alias.to, u.search) };

  // path không có phần mở rộng và không kết thúc bằng `/` ⇒ thêm `/` luôn, tránh bước 308 của Pages
  const last = path.split("/").pop();
  const target = last && !last.includes(".") ? path + "/" : path;
  return { status: 301, location: BLOG_ORIGIN + target + u.search };
}
