import { hugoUrlize } from "../url/hugo-urlize.js";
import profile from "../../src/_data/profile.js";
import { SITES, HUB } from "../../src/_data/sites.js";

const ABOUT = SITES.about.origin;
export const PERSON_ID = `${ABOUT}/#person`;

// Person dùng chung cho cả 3 site: một @id trên about (contracts/ui-contract.md, research R11).
export function personNode({ full = false } = {}) {
  const node = {
    "@type": "Person",
    "@id": PERSON_ID,
    name: profile.name,
    jobTitle: profile.role,
    url: `${ABOUT}/`,
    image: profile.avatar ? `${ABOUT}${profile.avatar}` : undefined,
    sameAs: profile.social.map((s) => s.url),
  };
  if (full) {
    node.description = profile.tagline;
    node.knowsAbout = profile.skills.flatMap((g) => g.items);
    node.alumniOf = profile.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school }));
  }
  return node;
}

const abs = (site, path) => (/^https?:\/\//.test(path) ? path : site.url + path);

// JSON an toàn khi nhúng trong <script>: escape `</` và U+2028/2029.
export const safeJson = (obj) =>
  JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(new RegExp("\\u2028", "g"), "\\u2028")
    .replace(new RegExp("\\u2029", "g"), "\\u2029");

function breadcrumb(site, items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: abs(site, it.url),
    })),
  };
}

const kindOf = (page, data) => {
  const input = (page.inputPath || "").replace(/^\.\//, "");
  if (input.startsWith("content/about/")) return "profile";
  if (page.url === "/") return "home";
  if (input.startsWith("content/posts/")) return "post";
  if (input.startsWith("content/projects/")) return "project";
  if (input.startsWith("content/pages/")) return "page";
  if (data.term || data.taxonomy || /^\/page\/\d+\/$/.test(page.url)) return "collection";
  return null;
};

/**
 * @param page  eleventy `page` (url, inputPath)
 * @param data  dữ liệu trang (title, description, rawDate, lastmod, lang, authors, categories, ogImage, term, taxonomy…)
 * @param site  src/_data/site.js
 * @returns chuỗi JSON-LD (đã escape) hoặc "" khi trang không cần
 */
export function jsonLd(page, data, site) {
  const kind = kindOf(page, data);
  if (!kind) return "";
  const url = abs(site, page.url);
  const isWork = site.key === "work";
  const home = { name: isWork ? "Work" : "Home", url: "/" };
  const person = personNode();
  const graph = [];

  if (kind === "home") {
    graph.push({
      "@type": "WebSite",
      name: site.name ? `ngoclb · ${site.name}` : site.title,
      url,
      description: site.description,
      inLanguage: site.lang,
      author: { "@id": PERSON_ID },
    });
    graph.push(person);
    // Trang chủ work là timeline project: thêm CollectionPage + ItemList (contracts/url-contract.md §2).
    const projects = isWork ? (data.collections?.projects ?? []) : [];
    if (projects.length) {
      graph.push({
        "@type": "CollectionPage",
        name: data.title,
        url,
        description: data.metaDescription || undefined,
        inLanguage: site.lang,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(site, p.url), name: p.data.title })),
        },
      });
    }
  } else if (kind === "profile") {
    graph.push({
      "@type": "ProfilePage",
      name: `${profile.name} — ${profile.role}`,
      url,
      description: data.metaDescription || profile.tagline,
      inLanguage: site.lang,
      mainEntity: personNode({ full: true }),
    });
  } else if (kind === "post") {
    const first = [].concat(data.authors ?? [])[0];
    const author = first
      ? { "@type": "Person", name: first, url: abs(site, `/authors/${hugoUrlize(first)}/`) }
      : { ...person };
    const cat = [].concat(data.categories ?? [])[0];
    const crumbs = [home];
    if (cat) crumbs.push({ name: cat, url: `/categories/${hugoUrlize(cat)}/` });
    crumbs.push({ name: data.title, url: page.url });
    graph.push({
      "@type": "BlogPosting",
      headline: data.title,
      description: data.metaDescription || data.description || undefined,
      datePublished: data.rawDate,
      dateModified: data.lastmod || data.rawDate,
      author,
      image: data.ogImage ? [data.ogImage] : undefined,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      inLanguage: data.lang || site.lang,
      url,
    });
    graph.push(breadcrumb(site, crumbs));
  } else if (kind === "project") {
    graph.push({
      "@type": "CreativeWork",
      name: data.title,
      description: data.metaDescription || undefined,
      url,
      image: data.ogImage ? [data.ogImage] : undefined,
      dateCreated: data.page?.date ? new Date(data.page.date).toISOString() : undefined,
      author: person,
      inLanguage: data.lang || site.lang,
    });
    graph.push(breadcrumb(site, [home, { name: data.title, url: page.url }]));
  } else if (kind === "collection") {
    const name = data.term?.name || data.taxonomy?.title || data.title;
    const crumbs = [home];
    if (data.term) crumbs.push({ name: data.term.taxonomy, url: `/${data.term.taxonomy}/` });
    crumbs.push({ name, url: page.url });
    const node = { "@type": "CollectionPage", name, url, description: data.metaDescription || undefined, inLanguage: site.lang };
    graph.push(node);
    graph.push(breadcrumb(site, crumbs));
  } else if (kind === "page") {
    graph.push({ "@type": "WebPage", name: data.title, url, description: data.metaDescription || undefined, inLanguage: data.lang || site.lang });
    graph.push(breadcrumb(site, [home, { name: data.title, url: page.url }]));
  }

  return safeJson({ "@context": "https://schema.org", "@graph": graph });
}

/**
 * JSON-LD của hub (ngoclb.com/): WebSite + Person chung @id với about; sameAs = social + 3 subdomain (ui-contract §4).
 */
export function hubJsonLd() {
  const person = personNode();
  person.sameAs = [...person.sameAs, ...["blog", "work", "about"].map((k) => `${SITES[k].origin}/`)];
  return safeJson({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${HUB.origin}/#website`, url: `${HUB.origin}/`, name: "ngoclb", publisher: { "@id": PERSON_ID } },
      person,
    ],
  });
}
