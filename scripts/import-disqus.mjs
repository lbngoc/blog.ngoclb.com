#!/usr/bin/env node
// Nhập bình luận Disqus (file export XML) vào GitHub Discussions cho giscus. Xem contracts/disqus-import.md.
// Idempotent: mỗi bình luận mang marker <!-- disqus-id: N --> trong body; chạy lại bỏ qua bản đã có.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { XMLParser } from "fast-xml-parser";
import TurndownService from "turndown";
import { normalizePath } from "../lib/url/normalize-path.js";

const POST_RE = /^\/\d{4}\/\d{2}\/[^/]+\/$/;
const HOST_RE = /^(www\.|blog\.)?ngoclb\.com$/i;
const SITE_URL = "https://blog.ngoclb.com";
const ZWSP = "​";

const sha1hex = (s) => createHash("sha1").update(s).digest("hex");
const arr = (v) => (v === undefined || v === null ? [] : [].concat(v));
const dsqId = (node) => (node && typeof node === "object" ? (node["dsq:id"] ?? null) : null);

/** XML export → { threads: Map(id → {link}), posts: [...] }. Không giữ email/IP/username. */
export function parseExport(xml) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "",
    parseTagValue: false,
    parseAttributeValue: false,
    trimValues: true,
    isArray: (name) => name === "thread" || name === "post",
  });
  const root = parser.parse(xml).disqus ?? {};
  const threads = new Map();
  for (const t of arr(root.thread)) threads.set(String(t["dsq:id"]), { link: String(t.link ?? "") });
  const posts = arr(root.post).map((p) => ({
    id: String(p["dsq:id"]),
    threadId: dsqId(arr(p.thread)[0]) === null ? null : String(dsqId(arr(p.thread)[0])),
    parentId: dsqId(p.parent) === null ? null : String(dsqId(p.parent)),
    author: String(p.author?.name ?? "").trim() || "Anonymous",
    createdAt: String(p.createdAt ?? ""),
    html: String(p.message ?? ""),
    isDeleted: String(p.isDeleted) === "true",
    isSpam: String(p.isSpam) === "true",
  }));
  return { threads, posts };
}

/** URL thread cũ → path (có `/` cuối); host lạ ⇒ null. */
export function threadPath(link) {
  let u;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  if (!HOST_RE.test(u.hostname)) return null;
  return normalizePath(u.pathname);
}

/** path → path bài hợp lệ (qua rule redirect nội bộ nếu cần) hoặc null. `redirects`: [{from,to}], `exists(path)`: bool. */
export function resolvePost(path, redirects, exists) {
  const ok = (p) => POST_RE.test(p) && exists(p);
  if (ok(path)) return path;
  const key = path.replace(/\/$/, "");
  const rule = redirects.find((r) => r.from.replace(/\/$/, "") === key);
  if (!rule || !rule.to.startsWith("/")) return null;
  const to = normalizePath(rule.to);
  return ok(to) ? to : null;
}

/** Lọc deleted/spam, gom theo bài, sắp theo thời gian, tính depth + tổ tiên cấp 1 (bỏ qua cha đã bị lọc). */
export function planImport(parsed, resolver) {
  const { threads, posts } = parsed;
  const byId = new Map(posts.map((p) => [p.id, p]));
  const valid = (p) => !p.isDeleted && !p.isSpam;
  const nearestValidParent = (p) => {
    let id = p.parentId;
    for (let guard = 0; id && guard < 1000; guard++) {
      const q = byId.get(id);
      if (!q) return null;
      if (valid(q)) return q;
      id = q.parentId;
    }
    return null;
  };
  const memo = new Map();
  const info = (p) => {
    if (!memo.has(p.id)) {
      const parent = nearestValidParent(p);
      if (!parent) memo.set(p.id, { depth: 1, top: p.id, parent: null });
      else {
        const pi = info(parent);
        memo.set(p.id, { depth: pi.depth + 1, top: pi.top, parent });
      }
    }
    return memo.get(p.id);
  };

  const threadTarget = new Map();
  const targetOf = (threadId) => {
    if (!threadTarget.has(threadId)) {
      const link = threads.get(threadId)?.link;
      const path = link ? threadPath(link) : null;
      threadTarget.set(threadId, { link: link || `(unknown thread ${threadId})`, post: path ? resolver(path) : null });
    }
    return threadTarget.get(threadId);
  };

  const out = new Map();
  const unmapped = new Map();
  const threadsWithComments = new Set();
  let validCount = 0;
  let mappedComments = 0;
  for (const p of posts.filter(valid)) {
    validCount++;
    threadsWithComments.add(p.threadId);
    const t = targetOf(p.threadId);
    if (!t.post) {
      unmapped.set(t.link, (unmapped.get(t.link) ?? 0) + 1);
      continue;
    }
    mappedComments++;
    const i = info(p);
    if (!out.has(t.post)) out.set(t.post, []);
    out.get(t.post).push({
      id: p.id,
      author: p.author,
      createdAt: p.createdAt,
      html: p.html,
      parentId: i.parent?.id ?? null,
      parentAuthor: i.parent?.author ?? null,
      depth: i.depth,
      topLevelAncestor: i.top,
    });
  }
  for (const list of out.values()) list.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || Number(a.id) - Number(b.id));
  return {
    posts: out,
    unmapped: [...unmapped].map(([link, count]) => ({ link, count })),
    stats: {
      threads: threads.size,
      withComments: threadsWithComments.size,
      mappedPosts: out.size,
      unmapped: unmapped.size,
      total: posts.length,
      skipped: posts.length - validCount,
      valid: validCount,
      mappedComments,
    },
  };
}

const td = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", emDelimiter: "_" });
td.addRule("img-as-link", {
  filter: "img",
  replacement: (_c, node) => {
    const src = node.getAttribute("src");
    return src ? `[${node.getAttribute("alt") || "image"}](${src})` : "";
  },
});
const escName = (s) => s.replace(/[\\*_`[\]<>]/g, "\\$&");

/** Body bình luận theo contracts/disqus-import.md. Không email/IP/username. */
export function commentBody(post, parentAuthor) {
  const md = td.turndown(post.html).replace(/@(?=[A-Za-z0-9_])/g, `@${ZWSP}`);
  const head = `**${escName(post.author)}** · ${post.createdAt.slice(0, 10)} · _imported from Disqus_`;
  const reply = post.depth >= 3 && parentAuthor ? `> replying to **${escName(parentAuthor)}**\n\n` : "";
  return `${head}\n\n${reply}${md}\n\n<!-- disqus-id: ${post.id} -->\n`;
}

export function discussionBody(term, base = SITE_URL) {
  return `${base}${term}\n\n<!-- sha1: ${sha1hex(term)} -->`;
}

export function existingIds(bodies) {
  const ids = new Set();
  for (const b of bodies) for (const m of String(b ?? "").matchAll(/<!--\s*disqus-id:\s*(\S+?)\s*-->/g)) ids.add(m[1]);
  return ids;
}

/** Báo cáo stdout. `existing`: Set disqus-id đã có trên GitHub (rỗng khi dry-run). */
export function formatReport(plan, { existing = new Set() } = {}) {
  const s = plan.stats;
  const all = [...plan.posts.values()].flat();
  const already = all.filter((c) => existing.has(c.id));
  const todo = all.filter((c) => !existing.has(c.id));
  const top = todo.filter((c) => c.depth === 1).length;
  const lines = [
    `threads: ${s.threads} | with comments: ${s.withComments} | mapped posts: ${s.mappedPosts} | unmapped: ${s.unmapped}`,
    `comments: total ${s.total} | skipped deleted/spam ${s.skipped} | already imported ${already.length} | to create ${todo.length} (top ${top}, replies ${todo.length - top})`,
  ];
  if (plan.unmapped.length) {
    lines.push("UNMAPPED:");
    for (const u of plan.unmapped) lines.push(`  ${u.link}  (${u.count} comments)`);
  }
  return lines.join("\n");
}

export function formatDryRun(plan, existing = new Set()) {
  const lines = [];
  for (const [path, list] of plan.posts) {
    lines.push("", path);
    for (const c of list) {
      const mark = existing.has(c.id) ? "  (already imported)" : "";
      lines.push(`  [${c.createdAt.slice(0, 10)}] ${c.author}${c.parentAuthor ? ` (reply→${c.parentAuthor})` : ""}${mark}`);
    }
  }
  return lines.join("\n");
}

// ---------- CLI ----------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseArgs(argv) {
  const o = { export: null, dryRun: false, limit: Infinity, allowUnmapped: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--export") o.export = argv[++i];
    else if (a === "--dry-run") o.dryRun = true;
    else if (a === "--limit") o.limit = Number(argv[++i]);
    else if (a === "--allow-unmapped") o.allowUnmapped = true;
  }
  return o;
}

function readRedirects(file) {
  return readFileSync(file, "utf8")
    .split("\n")
    .map((l) => l.trim().split(/\s+/))
    .filter(([from, to]) => from?.startsWith("/") && to?.startsWith("/") && !/[*:]/.test(from))
    .map(([from, to]) => ({ from, to }));
}

function githubClient(token) {
  return async function gql(query, variables = {}) {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "import-disqus" },
        body: JSON.stringify({ query, variables }),
      });
      const body = await res.json().catch(() => ({}));
      const limited = res.status === 403 || res.status === 429 || body.errors?.some((e) => /rate limit|abuse/i.test(e.message ?? ""));
      if (limited && attempt < 3) {
        const wait = Number(res.headers.get("retry-after")) * 1000 || 60_000;
        console.error(`rate limit — chờ ${Math.round(wait / 1000)}s rồi thử lại (${attempt + 1}/3)`);
        await sleep(wait);
        continue;
      }
      if (!res.ok || body.errors) throw new Error(`GitHub ${res.status}: ${body.errors?.map((e) => e.message).join("; ") ?? res.statusText}`);
      return body.data;
    }
  };
}

async function loadState(gql, { owner, name, categoryId }, plan) {
  const repo = await gql(
    `query($owner:String!,$name:String!){repository(owner:$owner,name:$name){id discussionCategories(first:50){nodes{id name}}}}`,
    { owner, name },
  );
  const repositoryId = repo.repository.id;
  if (!repo.repository.discussionCategories.nodes.some((c) => c.id === categoryId)) {
    throw new Error(`categoryId ${categoryId} không có trong ${owner}/${name}`);
  }
  // Liệt kê discussion của category (ổn định hơn search, không trễ chỉ mục), khớp theo marker sha1.
  const bySha = new Map();
  for (let after = null; ; ) {
    const d = await gql(
      `query($owner:String!,$name:String!,$cat:ID!,$after:String){repository(owner:$owner,name:$name){discussions(first:100,after:$after,categoryId:$cat){nodes{id body} pageInfo{hasNextPage endCursor}}}}`,
      { owner, name, cat: categoryId, after },
    );
    const page = d.repository.discussions;
    for (const n of page.nodes) {
      const m = /<!--\s*sha1:\s*([0-9a-f]{40})\s*-->/.exec(n.body ?? "");
      if (m) bySha.set(m[1], n.id);
    }
    if (!page.pageInfo.hasNextPage) break;
    after = page.pageInfo.endCursor;
  }
  const states = new Map();
  for (const term of plan.posts.keys()) {
    const discussionId = bySha.get(sha1hex(term)) ?? null;
    const ids = new Set();
    const top = new Map(); // disqus-id → id comment GitHub (cấp 1)
    if (discussionId) {
      for (let after = null; ; ) {
        const d = await gql(
          `query($id:ID!,$after:String){node(id:$id){... on Discussion{comments(first:100,after:$after){nodes{id body replies(first:100){nodes{body}}} pageInfo{hasNextPage endCursor}}}}}`,
          { id: discussionId, after },
        );
        const page = d.node.comments;
        for (const c of page.nodes) {
          const own = existingIds([c.body]);
          for (const id of own) {
            ids.add(id);
            top.set(id, c.id);
          }
          for (const id of existingIds(c.replies.nodes.map((r) => r.body))) ids.add(id);
        }
        if (!page.pageInfo.hasNextPage) break;
        after = page.pageInfo.endCursor;
      }
    }
    states.set(term, { discussionId, ids, top });
  }
  return { repositoryId, states };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const die = (code, msg) => {
    console.error(msg);
    process.exit(code);
  };
  if (!opts.export) die(2, "Dùng: node scripts/import-disqus.mjs --export <disqus-export.xml> [--dry-run] [--limit N] [--allow-unmapped]");
  if (!existsSync(opts.export)) die(2, `Không thấy file export: ${opts.export}`);
  if (!existsSync("_site/blog")) die(2, "Chưa có _site — chạy `npm run build:blog` trước");
  const site = (await import("../src/_data/site.js")).default;
  const c = site.comments;
  if (!c?.repo) die(2, "site.comments.repo thiếu trong src/_data/site.js");
  const token = process.env.GITHUB_TOKEN_BOT;
  if (!opts.dryRun) {
    if (!c.categoryId) die(2, "site.comments.categoryId trống — tạo category Comments và điền ID trước");
    if (!token) die(2, "Thiếu biến môi trường GITHUB_TOKEN_BOT");
  }

  const redirects = readRedirects("_site/blog/_redirects");
  const exists = (p) => existsSync(join("_site/blog", decodeURI(p), "index.html"));
  const plan = planImport(parseExport(readFileSync(opts.export, "utf8")), (p) => resolvePost(p, redirects, exists));
  const unmappedBlocks = plan.unmapped.length > 0 && !opts.allowUnmapped;

  if (opts.dryRun) {
    console.log(formatReport(plan));
    console.log(formatDryRun(plan));
    process.exit(unmappedBlocks ? 3 : 0);
  }

  try {
    const gql = githubClient(token);
    const [owner, name] = c.repo.split("/");
    const { repositoryId, states } = await loadState(gql, { owner, name, categoryId: c.categoryId }, plan);
    const existing = new Set([...states.values()].flatMap((s) => [...s.ids]));
    console.log(formatReport(plan, { existing }));
    if (unmappedBlocks) process.exit(3);

    let created = 0;
    outer: for (const [term, list] of plan.posts) {
      const st = states.get(term);
      for (const cm of list) {
        if (st.ids.has(cm.id)) continue;
        if (created >= opts.limit) break outer;
        if (!st.discussionId) {
          const d = await gql(
            `mutation($input:CreateDiscussionInput!){createDiscussion(input:$input){discussion{id}}}`,
            { input: { repositoryId, categoryId: c.categoryId, title: term, body: discussionBody(term, site.url) } },
          );
          st.discussionId = d.createDiscussion.discussion.id;
          await sleep(1000);
        }
        const replyToId = cm.depth > 1 ? st.top.get(cm.topLevelAncestor) : undefined;
        if (cm.depth > 1 && !replyToId) throw new Error(`không tìm thấy bình luận cấp 1 (disqus-id ${cm.topLevelAncestor}) cho ${cm.id} ở ${term}`);
        const d = await gql(
          `mutation($input:AddDiscussionCommentInput!){addDiscussionComment(input:$input){comment{id}}}`,
          { input: { discussionId: st.discussionId, body: commentBody(cm, cm.parentAuthor), ...(replyToId ? { replyToId } : {}) } },
        );
        if (cm.depth === 1) st.top.set(cm.id, d.addDiscussionComment.comment.id);
        st.ids.add(cm.id);
        created++;
        console.log(`+ ${term} [${cm.createdAt.slice(0, 10)}] ${cm.author}`);
        await sleep(1000);
      }
    }
    console.log(`xong: đã tạo ${created} bình luận`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
