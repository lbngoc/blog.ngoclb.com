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

  const alias = aliases.find((a) => noSlash(a.from) === noSlash(path));
  if (alias) return { status: 301, location: withQuery(BLOG_ORIGIN + alias.to, u.search) };

  return { status: 301, location: BLOG_ORIGIN + path + u.search };
}
