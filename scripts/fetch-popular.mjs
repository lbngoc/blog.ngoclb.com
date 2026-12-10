#!/usr/bin/env node
// Lấy lượt xem 90 ngày từ GA4 Data API → src/_data/popular.json (contracts/popular-snapshot.md).
// Chỉ dùng built-in của Node: node:crypto, node:fs và fetch.
import { createSign } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { normalizePath } from "../lib/url/normalize-path.js";

export { normalizePath };

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const MAX_ITEMS = 200;

const b64u = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");

/** Gộp path trùng (cộng views), sắp giảm dần, ≤ 200, bỏ views < 1. */
export function toSnapshot(rows, meta) {
  const sum = new Map();
  for (const r of rows) {
    const views = Math.round(Number(r.views));
    if (!(views >= 1)) continue;
    const path = normalizePath(r.path);
    sum.set(path, (sum.get(path) ?? 0) + views);
  }
  const items = [...sum.entries()]
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views || a.path.localeCompare(b.path))
    .slice(0, MAX_ITEMS);
  return { source: "ga4", property: meta.property, host: meta.host, range: meta.range, fetchedAt: meta.fetchedAt, items };
}

export function sameItems(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((x, i) => x.path === b[i].path && x.views === b[i].views);
}

/** JWT RS256 cho luồng service account (jwt-bearer). `key` = JSON khoá service account. */
export function buildJwt(key, now = Math.floor(Date.now() / 1000)) {
  const head = b64u({ alg: "RS256", typ: "JWT" });
  const claim = b64u({ iss: key.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 });
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(key.private_key).toString("base64url");
  return `${head}.${claim}.${sig}`;
}

async function googleError(res) {
  const body = await res.json().catch(() => ({}));
  return `${res.status} ${body.error?.message ?? body.error_description ?? body.error ?? res.statusText}`;
}

async function fetchRows({ key, propertyId, host, days }) {
  const tokenRes = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: buildJwt(key) }),
  });
  if (!tokenRes.ok) throw new Error(`token: ${await googleError(tokenRes)}`);
  const { access_token } = await tokenRes.json();
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`, {
    method: "POST",
    headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
      dimensions: [{ name: "pagePath" }],
      metrics: [{ name: "screenPageViews" }],
      dimensionFilter: { filter: { fieldName: "hostName", stringFilter: { matchType: "EXACT", value: host } } },
      orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      limit: "200",
    }),
  });
  if (!res.ok) throw new Error(`runReport: ${await googleError(res)}`);
  const data = await res.json();
  return (data.rows ?? []).map((r) => ({ path: r.dimensionValues[0].value, views: Number(r.metricValues[0].value) }));
}

function parseArgs(argv) {
  const o = { dryRun: false, out: "src/_data/popular.json", days: 90, host: "blog.ngoclb.com" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--out") o.out = argv[++i];
    else if (a === "--days") o.days = Number(argv[++i]);
    else if (a === "--host") o.host = argv[++i];
  }
  return o;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const missing = ["GA4_SA_KEY", "GA4_PROPERTY_ID"].filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`Thiếu biến môi trường: ${missing.join(", ")}`);
    process.exit(2);
  }
  let key;
  try {
    key = JSON.parse(process.env.GA4_SA_KEY);
  } catch {
    console.error("GA4_SA_KEY không phải JSON hợp lệ");
    process.exit(2);
  }
  const propertyId = process.env.GA4_PROPERTY_ID.replace(/^properties\//, "");
  let rows;
  try {
    rows = await fetchRows({ key, propertyId, host: opts.host, days: opts.days });
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  const snap = toSnapshot(rows, {
    property: `properties/${propertyId}`,
    host: opts.host,
    range: { start: `${opts.days}daysAgo`, end: "today" },
    fetchedAt: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
  });
  if (opts.dryRun) {
    console.log(`Top 20 / ${snap.items.length} path:`);
    for (const it of snap.items.slice(0, 20)) console.log(`${String(it.views).padStart(7)}  ${it.path}`);
    return;
  }
  let old = null;
  if (existsSync(opts.out)) {
    try {
      old = JSON.parse(readFileSync(opts.out, "utf8"));
    } catch {}
  }
  if (old && sameItems(old.items, snap.items)) {
    console.log("unchanged");
    return;
  }
  writeFileSync(opts.out, `${JSON.stringify(snap, null, 2)}\n`);
  console.log(`ghi ${opts.out}: ${snap.items.length} path`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
