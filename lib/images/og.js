import Image from "@11ty/eleventy-img";
import { resolveFeatured } from "./featured.js";
import { imageSourceFor } from "./paths.js";
import SITES, { currentSite } from "../../src/_data/sites.js";
import { imageCacheDir } from "./cache.js";

// Ảnh Open Graph tuyệt đối 1200px jpeg: ảnh đại diện của trang, mặc định site.homepageImage.
export async function ogImageUrl(data, site) {
  const featured = data.images ? resolveFeatured({ data: { images: data.images, title: data.title, page: data.page } }) : null;
  if (featured?.isExternal) return featured.url;
  const src = featured?.src ?? imageSourceFor(site.homepageImage);
  if (!src) return null;
  const stats = await Image(src.replace(/^\//, ""), {
    formats: ["jpeg"],
    widths: [1200],
    urlPath: "/img/",
    outputDir: imageCacheDir((SITES[site.key] ?? currentSite()).key),
    sharpOptions: { limitInputPixels: false },
    cacheOptions: { directory: ".cache", duration: "1w" },
  });
  return site.url + stats.jpeg[0].url;
}
