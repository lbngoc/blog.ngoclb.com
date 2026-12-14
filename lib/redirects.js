// Sinh nội dung `_redirects` (Cloudflare Pages) theo contracts/url-contract.md §3.
const MAX_STATIC = 2000;
const MAX_DYNAMIC = 100;

const stripQuery = (p) => p.replace(/[?#].*$/, "");
const isFileLike = (p) => /\.[a-z0-9]+$/i.test(p);
const withSlash = (p) => (p.endsWith("/") || isFileLike(p) ? p : `${p}/`);
const noSlash = (p) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);
const isDynamic = (from) => from.includes("*") || /:[A-Za-z_]/.test(from);
// Pattern của rule động ⇒ RegExp (`*` = splat, `:name` = một đoạn path).
const dynamicRegex = (from) =>
  new RegExp(`^${from.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/:[A-Za-z_]\w*/g, "[^/]+")}$`);

export function buildRedirects({ legacy = [], pages, moves = [], aliases = [], sections = [], feeds = [] }) {
  const pageSet = pages instanceof Set ? pages : new Set(pages);
  const isPage = (p) => pageSet.has(stripQuery(p)) || pageSet.has(withSlash(stripQuery(p)));

  const rules = []; // { from, to, status, origin, raw? }
  const froms = new Set();
  const push = (rule) => {
    if (froms.has(rule.from)) throw new Error(`Redirect trùng from: ${rule.from}`);
    froms.add(rule.from);
    rules.push(rule);
  };

  // (1) legacy nguyên văn
  const legacyInternal = new Map();
  for (const r of legacy) {
    push({ from: r.from, to: r.to, status: r.status, origin: "legacy", raw: r.raw });
    if (!r.external) legacyInternal.set(noSlash(r.from), r);
  }

  // Đích alias trỏ vào from của rule legacy nội bộ ⇒ đi thẳng tới đích cuối (không chain).
  const finalTarget = (to) => {
    const hop = legacyInternal.get(noSlash(stripQuery(to)));
    return hop ? withSlash(hop.to) : to;
  };

  // (1b) moves — URL đã chuyển sang site khác: đích tuyệt đối, một bước, đứng trước alias để thắng khi trùng from
  for (const m of moves) {
    if (!/^https?:\/\//.test(m.to)) throw new Error(`Move phải có đích tuyệt đối: ${m.from} → ${m.to}`);
    for (const from of [withSlash(m.from), noSlash(m.from)]) {
      if (!froms.has(from)) push({ from, to: m.to, status: 301, origin: "move" });
    }
  }

  // (2) alias — cả biến thể có và không có `/` cuối
  const seenAlias = new Set();
  for (const a of aliases) {
    const key = noSlash(a.from);
    if (seenAlias.has(key)) throw new Error(`Alias trùng: ${a.from}`);
    seenAlias.add(key);
    const to = finalTarget(a.to);
    const variants = isFileLike(a.from) ? [a.from] : [withSlash(a.from), noSlash(a.from)];
    for (const from of variants) {
      if (froms.has(from)) continue; // đã có rule legacy cùng from (rule cũ thắng)
      push({ from, to, status: 301, origin: "alias" });
    }
  }

  // (3) section, (4) feed
  for (const s of sections) {
    for (const from of [withSlash(s.from), noSlash(s.from)]) {
      if (!froms.has(from)) push({ from, to: s.to, status: 301, origin: "section" });
    }
  }
  for (const f of feeds) push({ from: f.from, to: f.to, status: 301, origin: "feed" });

  // Bất biến R-1, R-2
  for (const r of rules) {
    if (/^https?:\/\//.test(r.to)) continue;
    if (!isPage(r.to)) throw new Error(`Đích redirect không phải trang có thật: ${r.from} → ${r.to}`);
    if (froms.has(stripQuery(r.to))) throw new Error(`Redirect chain: ${r.from} → ${r.to}`);
  }
  for (const r of rules) {
    if (!isDynamic(r.from) && pageSet.has(r.from)) {
      throw new Error(`Redirect from trùng trang 200 thật: ${r.from}`);
    }
  }

  // R-3
  const dynamic = rules.filter((r) => isDynamic(r.from)).length;
  const staticCount = rules.length - dynamic;
  if (staticCount >= MAX_STATIC) throw new Error(`Quá nhiều static redirect: ${staticCount} (giới hạn < ${MAX_STATIC})`);
  if (dynamic >= MAX_DYNAMIC) throw new Error(`Quá nhiều dynamic redirect: ${dynamic} (giới hạn < ${MAX_DYNAMIC})`);

  // Cloudflare tính mọi rule đứng SAU rule động đầu tiên là động (giới hạn 100) ⇒ rule tĩnh lên trước, rule động
  // xuống cuối (giữ thứ tự trong từng nhóm). Rule tĩnh khớp pattern của một rule động đứng trước nó sẽ đổi kết quả
  // khi được dời lên ⇒ chặn.
  rules.forEach((r, i) => {
    if (isDynamic(r.from)) return;
    const shadow = rules.slice(0, i).find((d) => isDynamic(d.from) && dynamicRegex(d.from).test(r.from));
    if (shadow) throw new Error(`Rule tĩnh ${r.from} nằm sau rule động ${shadow.from} khớp nó — đổi thứ tự sẽ đổi kết quả`);
  });
  const ordered = [...rules.filter((r) => !isDynamic(r.from)), ...rules.filter((r) => isDynamic(r.from))];
  const lines = ordered.map((r) => r.raw ?? `${r.from} ${r.to} ${r.status}`);
  return { lines, rules: ordered, stats: { static: staticCount, dynamic, total: rules.length } };
}
