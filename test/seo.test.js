import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonLd } from "../lib/filters/json-ld.js";
import { metaDescription, pickDescription } from "../lib/filters/meta.js";
import { excerpt } from "../lib/filters/excerpt.js";

const site = { url: "https://blog.ngoclb.com", title: "ngoclb", description: "d", author: "ngoclb", lang: "en" };

test("BlogPosting + BreadcrumbList cho bài", () => {
  const out = JSON.parse(
    jsonLd(
      { url: "/2022/07/x/", inputPath: "./content/posts/x.md" },
      { title: "X </script>", rawDate: "2022-07-01T01:00:00+07:00", authors: ["Luke Duncan"], categories: ["Code Snippets"], ogImage: "https://blog.ngoclb.com/img/a.jpeg", lang: "vi" },
      site,
    ),
  );
  const post = out["@graph"].find((n) => n["@type"] === "BlogPosting");
  assert.equal(post.datePublished, "2022-07-01T01:00:00+07:00");
  assert.equal(post.inLanguage, "vi");
  assert.equal(post.author.name, "Luke Duncan");
  assert.equal(post.mainEntityOfPage["@id"], "https://blog.ngoclb.com/2022/07/x/");
  const crumbs = out["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement.map((i) => i.name);
  assert.deepEqual(crumbs, ["Home", "Code Snippets", "X </script>"]);
});

test("không để lọt </ trong chuỗi JSON", () => {
  const s = jsonLd({ url: "/p/", inputPath: "content/posts/p.md" }, { title: "</script><b>", rawDate: "2020-01-01" }, site);
  assert.ok(!s.includes("</"));
});

test("trang chủ là WebSite; project là CreativeWork; term là CollectionPage", () => {
  const types = (p, d) => JSON.parse(jsonLd(p, d, site))["@graph"].map((n) => n["@type"]);
  assert.deepEqual(types({ url: "/" }, {}), ["WebSite", "Person"]);
  assert.deepEqual(types({ url: "/project/a/", inputPath: "content/projects/a.md" }, { title: "A" }), ["CreativeWork", "BreadcrumbList"]);
  assert.deepEqual(types({ url: "/tags/css/" }, { term: { name: "css", taxonomy: "tags" } }), ["CollectionPage", "BreadcrumbList"]);
  assert.equal(jsonLd({ url: "/404.html" }, {}, site), "");
});

test("metaDescription ≤ 160 ký tự", () => {
  const long = "word ".repeat(100);
  assert.ok(metaDescription(long).length <= 160);
  assert.equal(metaDescription("  ngắn  gọn "), "ngắn gọn");
});

test("<!--more-->: tóm tắt = phần trước tag; meta cắt ≤ 160 ký tự", () => {
  const body = `<p>Mở đầu ngắn.</p><!--more--><p>${"dài ".repeat(100)}</p>`;
  assert.equal(excerpt(body), "Mở đầu ngắn.");
  assert.equal(pickDescription({}, body), "Mở đầu ngắn.");
  const longLead = `<p>${"chữ ".repeat(100)}</p><!--more--><p>sau</p>`;
  assert.ok(pickDescription({}, longLead).length <= 160);
  assert.doesNotMatch(excerpt(longLead), /sau/);
  assert.equal(pickDescription({ description: "Mô tả" }, body), "Mô tả");
});

test("/portfolio/ là CollectionPage có mainEntity ItemList đủ 25 mục", () => {
  const projects = Array.from({ length: 25 }, (_, i) => ({ url: `/project/p${i}/`, data: { title: `P${i}` } }));
  const g = JSON.parse(jsonLd({ url: "/portfolio/" }, { title: "Portfolio", collections: { projects } }, site))["@graph"];
  const list = g.find((n) => n["@type"] === "CollectionPage").mainEntity;
  assert.equal(list["@type"], "ItemList");
  assert.equal(list.itemListElement.length, 25);
  assert.deepEqual(list.itemListElement[0], { "@type": "ListItem", position: 1, url: `${site.url}/project/p0/`, name: "P0" });
  // trang collection khác không có ItemList
  const other = JSON.parse(jsonLd({ url: "/tags/css/" }, { term: { name: "css", taxonomy: "tags" }, collections: { projects } }, site))["@graph"];
  assert.equal(other[0].mainEntity, undefined);
});
