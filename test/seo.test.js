import { test } from "node:test";
import assert from "node:assert/strict";
import { jsonLd, hubJsonLd, PERSON_ID } from "../lib/filters/json-ld.js";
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

test("trang chủ work: WebSite + CollectionPage có mainEntity ItemList đủ 25 mục", () => {
  const work = { ...site, key: "work", url: "https://work.ngoclb.com" };
  const projects = Array.from({ length: 25 }, (_, i) => ({ url: `/p${i}/`, data: { title: `P${i}` } }));
  const g = JSON.parse(jsonLd({ url: "/" }, { title: "Work", collections: { projects } }, work))["@graph"];
  assert.deepEqual(g.map((n) => n["@type"]), ["WebSite", "Person", "CollectionPage"]);
  const list = g.find((n) => n["@type"] === "CollectionPage").mainEntity;
  assert.equal(list["@type"], "ItemList");
  assert.equal(list.itemListElement.length, 25);
  assert.deepEqual(list.itemListElement[0], { "@type": "ListItem", position: 1, url: "https://work.ngoclb.com/p0/", name: "P0" });
  // trang chủ blog và trang collection khác không có ItemList
  const blogHome = JSON.parse(jsonLd({ url: "/" }, { collections: { projects } }, site))["@graph"];
  assert.ok(!blogHome.some((n) => n.mainEntity));
  const other = JSON.parse(jsonLd({ url: "/tags/css/" }, { term: { name: "css", taxonomy: "tags" }, collections: { projects } }, site))["@graph"];
  assert.equal(other[0].mainEntity, undefined);
});

test("project trên work: breadcrumb Work → tên project; technologies là CollectionPage", () => {
  const work = { ...site, key: "work", url: "https://work.ngoclb.com" };
  const g = JSON.parse(jsonLd({ url: "/a/", inputPath: "content/projects/a.md" }, { title: "A" }, work))["@graph"];
  const crumbs = g.find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.deepEqual(crumbs.map((c) => [c.name, c.item]), [["Work", "https://work.ngoclb.com/"], ["A", "https://work.ngoclb.com/a/"]]);
  const t = JSON.parse(jsonLd({ url: "/technologies/" }, { title: "Technologies", taxonomy: { key: "technologies", title: "Technologies" } }, work))["@graph"];
  assert.equal(t[0]["@type"], "CollectionPage");
  const term = JSON.parse(jsonLd({ url: "/technologies/php/" }, { term: { name: "PHP", taxonomy: "technologies" } }, work))["@graph"];
  assert.equal(term[0]["@type"], "CollectionPage");
});

test("about: ProfilePage với mainEntity Person (@id about); trang chủ blog/work dùng cùng Person", () => {
  const about = { ...site, key: "about", name: "About", url: "https://about.ngoclb.com" };
  const g = JSON.parse(jsonLd({ url: "/", inputPath: "content/about/index.md" }, { title: "About" }, about))["@graph"];
  assert.deepEqual(g.map((n) => n["@type"]), ["ProfilePage"]);
  const p = g[0].mainEntity;
  assert.equal(p["@type"], "Person");
  assert.equal(p["@id"], "https://about.ngoclb.com/#person");
  assert.equal(p.url, "https://about.ngoclb.com/");
  assert.ok(p.sameAs.length >= 1 && p.knowsAbout.length >= 1);
  const home = JSON.parse(jsonLd({ url: "/" }, {}, { ...site, key: "blog", name: "Blog" }))["@graph"];
  assert.equal(home[0].name, "ngoclb · Blog");
  assert.deepEqual(home[0].author, { "@id": "https://about.ngoclb.com/#person" });
  assert.equal(home[1]["@id"], "https://about.ngoclb.com/#person");
  assert.ok(!JSON.stringify(home).includes("luongbaongoc"));
});

test("hubJsonLd: WebSite + Person chung @id, sameAs gồm social + 3 subdomain", () => {
  const out = JSON.parse(hubJsonLd());
  const [web, person] = out["@graph"];
  assert.equal(web["@type"], "WebSite");
  assert.equal(web["@id"], "https://ngoclb.com/#website");
  assert.equal(web.url, "https://ngoclb.com/");
  assert.deepEqual(web.publisher, { "@id": PERSON_ID });
  assert.equal(person["@type"], "Person");
  assert.equal(person["@id"], PERSON_ID);
  for (const u of ["https://blog.ngoclb.com/", "https://work.ngoclb.com/", "https://about.ngoclb.com/", "https://github.com/lbngoc"]) {
    assert.ok(person.sameAs.includes(u), u);
  }
  assert.ok(!hubJsonLd().includes("</"));
});
