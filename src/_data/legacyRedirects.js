// Sai khác duy nhất so với nguồn: (1) đích http:// → https:// (Cloudflare Pages từ chối rule đích http://);
// (2) `/tags/devtools` → `/tags/devtools/` (tránh bước 308 thêm của Pages).
// 18 rule cũ từ ../src/static/_redirects (nguyên văn; 2 rule nội bộ thêm 301, affiliate mặc định 302).
export const legacyRedirects = [
  "/sitemap_index.xml /sitemap.xml 301",
  "/categories/devtools /tags/devtools/ 301",
  "/ionic-pos-app-src https://codecanyon.net/item/ionic-pos-app-manage-orders-menu-items-print-bills/25773625?ref=ngoclb",
  "/greencloudvps https://greencloudvps.com/aff.php?aff=967",
  "/vultr-vps https://www.vultr.com/?ref=6922713-3B",
  "/exabytes https://billing.exabytes.com/mypanel/aff.php?aff=8000226",
  "/stablehost https://billing.stablehost.com/aff.php?aff=6237",
  "/godaddy https://click.godaddy.com/affiliate?isc=cjc1off30&url=https://www.godaddy.com/offers/generic/30off",
  "/hostinger https://www.hostg.xyz/aff_c?offer_id=6&aff_id=49269",
  "/azdigi https://aff.azdigi.com/677-3-1-2.html",
  "/hawkhost https://my.hawkhost.com/aff.php?aff=12379",
  "/namesilo/* https://www.namesilo.com/:splat?rid=fbba864gf",
  "/racknerd https://my.racknerd.com/aff.php?aff=8543",
  "/stacksocial https://www.stacksocial.com?rid=4445559",
  "/codecanyon/* https://1.envato.market/c/5012974/275988/4415?u=https://codecanyon.net/:splat",
  "/themeforest/* https://1.envato.market/c/5012974/275988/4415?u=https://themeforest.net/:splat",
  "/envato/* https://1.envato.market/c/5012974/275988/4415?u=https://:splat",
  "/envato-element/* https://1.envato.market/c/5012974/298927/4662",
];

export function parseLegacy(lines = legacyRedirects) {
  return lines.map((line) => {
    const [from, to, status] = line.trim().split(/\s+/);
    const external = /^https?:\/\//.test(to);
    return { from, to, status: Number(status) || 302, external, raw: line.trim() };
  });
}

export default legacyRedirects;
