// Quyết định redirect cho domain cũ (url-contract §5–§6): luôn đúng 1 bước tới đích cuối.
//  - ngoclb.com / www: legacy → alias (đích tuyệt đối: blog/work/about) → blog cùng path
//  - luongbaongoc.com / www: repo app → apps.ngoclb.com, CV cũ → about/cv.pdf, còn lại → about
//  - Hub (spec 004): trên host không phải luongbaongoc, 4 path HUB_PATHS ⇒ { serve } (Function trả file hub, 200)
export const BLOG_ORIGIN = "https://blog.ngoclb.com";
export const ABOUT_ORIGIN = "https://about.ngoclb.com";
export const APPS_ORIGIN = "https://apps.ngoclb.com";
const LUONGBAONGOC = new Set(["luongbaongoc.com", "www.luongbaongoc.com"]);
/** Path của hub trên host ngoclb (và *.pages.dev / localhost) ⇒ file trong public/ mà Function phải phục vụ. */
export const HUB_PATHS = { "/": "/", "/index.html": "/", "/robots.txt": "/robots.txt", "/sitemap.xml": "/sitemap.xml" };
export const isLuongbaongoc = (host) => LUONGBAONGOC.has(String(host).toLowerCase());
const OLD_CV = "/CV_NgocLB_202104.pdf";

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

function resolveLuongbaongoc(path, search, appRepos) {
  if (path === OLD_CV) return { status: 301, location: `${ABOUT_ORIGIN}/cv.pdf${search}` };
  const repo = path.split("/")[1];
  if (repo && appRepos.includes(repo)) {
    const target = path === `/${repo}` ? `${path}/` : path;
    return { status: 301, location: `${APPS_ORIGIN}${target}${search}` };
  }
  return { status: 301, location: `${ABOUT_ORIGIN}/${search}` };
}

/**
 * @param url     đường dẫn (+query) hoặc URL đầy đủ của request
 * @param rules   { legacy: [{from,to,status,external}], aliases: [{from,to (URL tuyệt đối)}], appRepos: string[] }
 * @param host    hostname của request (mặc định lấy từ `url`, hoặc ngoclb.com khi `url` chỉ là đường dẫn)
 * @returns       { status, location } (redirect) hoặc { serve } (path trong public/ — hub; chỉ host không phải luongbaongoc)
 */
export function resolve(url, { legacy = [], aliases = [], appRepos = [] }, host) {
  const u = new URL(url, "https://ngoclb.com");
  const path = u.pathname;
  if (LUONGBAONGOC.has((host ?? u.hostname).toLowerCase())) return resolveLuongbaongoc(path, u.search, appRepos);

  if (Object.hasOwn(HUB_PATHS, path)) return { serve: HUB_PATHS[path] };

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
  if (alias) return { status: 301, location: withQuery(alias.to, u.search) };

  // path không có phần mở rộng và không kết thúc bằng `/` ⇒ thêm `/` luôn, tránh bước 308 của Pages
  const last = path.split("/").pop();
  const target = last && !last.includes(".") ? path + "/" : path;
  return { status: 301, location: BLOG_ORIGIN + target + u.search };
}
