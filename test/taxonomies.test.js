import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTaxonomies, TAXONOMIES } from "../lib/collections/taxonomies.js";

const post = (title, date, data = {}) => ({ url: `/p/${title}/`, date: new Date(date), data: { title, ...data } });
const project = (title, date, technologies) => ({ url: `/${title}/`, date: new Date(date), data: { title, technologies } });

test("gom term từ bài và technologies của project, slug = hugoUrlize(name)", () => {
  const posts = [
    post("a", "2020-01-01", { tags: ["Ionic Framework", "css"], categories: ["Code Snippets"], authors: ["Luke Duncan"] }),
    post("b", "2021-01-01", { tags: ["css"], series: ["Themes Guide"] }),
  ];
  const projects = [project("p1", "2019-01-01", ["Ionic Framework"])];
  const { taxonomies } = buildTaxonomies(posts, projects, {}, []);
  const tags = taxonomies.tags;
  const css = tags.find((t) => t.slug === "css");
  assert.deepEqual(css.items.map((i) => i.data.title), ["b", "a"]); // ngày giảm dần
  assert.equal(css.url, "/tags/css/");
  const ionic = taxonomies.technologies.find((t) => t.slug === "ionic-framework");
  assert.equal(ionic.name, "Ionic Framework");
  assert.equal(ionic.items.length, 1);
  assert.equal(taxonomies.authors[0].slug, "luke-duncan");
  assert.equal(taxonomies.series[0].url, "/series/themes-guide/");
});

test("trùng slug thì gộp", () => {
  const posts = [post("a", "2020-01-01", { tags: ["Node.js"] }), post("b", "2020-02-01", { tags: ["node.js"] })];
  const { taxonomies } = buildTaxonomies(posts, [], {}, []);
  assert.equal(taxonomies.tags.length, 1);
  assert.equal(taxonomies.tags[0].items.length, 2);
});

test("luôn có đủ 5 key taxonomy kể cả rỗng", () => {
  const { taxonomies } = buildTaxonomies([], [], {}, []);
  assert.deepEqual(Object.keys(taxonomies).sort(), [...TAXONOMIES].sort());
  for (const k of TAXONOMIES) assert.deepEqual(taxonomies[k], []);
});

test("term trùng from của rule cũ không nằm trong flatTerms", () => {
  const posts = [post("a", "2020-01-01", { categories: ["devtools"], tags: ["devtools"] })];
  const legacy = [{ from: "/categories/devtools", to: "/tags/devtools", status: 301, external: false }];
  const { taxonomies, flatTerms } = buildTaxonomies(posts, [], {}, legacy);
  assert.equal(taxonomies.categories.length, 1); // vẫn là term của bài
  assert.deepEqual(flatTerms.map((t) => t.url), ["/tags/devtools/"]);
});

test("term trong termData (alias/mô tả) được gộp, kể cả khi chưa có bài", () => {
  const termData = { tags: { devtools: { description: "d", aliases: ["developer-tools"] }, index: {} } };
  const posts = [post("a", "2020-01-01", { tags: ["devtools"] })];
  const { taxonomies } = buildTaxonomies(posts, [], termData, []);
  const dev = taxonomies.tags.find((t) => t.slug === "devtools");
  assert.equal(dev.description, "d");
  assert.deepEqual(dev.aliases, ["/tags/developer-tools/"]);
  assert.ok(taxonomies.tags.find((t) => t.slug === "index"));
});

test("taxonomy theo site: work chỉ technologies (từ project), blog không có technologies", () => {
  const posts = [post("a", "2020-01-01", { tags: ["css"], technologies: ["Nope"] })];
  const projects = [project("p1", "2019-01-01", ["PHP"])];
  const work = buildTaxonomies([], projects, {}, [], ["technologies"]);
  assert.deepEqual(Object.keys(work.taxonomies), ["technologies"]);
  assert.deepEqual(work.flatTerms.map((t) => t.url), ["/technologies/php/"]);
  const blog = buildTaxonomies(posts, projects, {}, [], ["categories", "tags", "series", "authors"]);
  assert.deepEqual(Object.keys(blog.taxonomies).sort(), ["authors", "categories", "series", "tags"]);
  assert.ok(!blog.flatTerms.some((t) => t.taxonomy === "technologies"));
  assert.deepEqual(buildTaxonomies(posts, projects, {}, [], []).flatTerms, []);
});
