import site from "./site.js";
import { ogImageUrl } from "../../lib/images/og.js";

export default {
  // Ảnh OG tuyệt đối (chỉ trang HTML) — dùng cho <meta og:image> và JSON-LD.
  ogImage: async (data) => {
    // Eleventy chạy hàm này một lần với Proxy để dò biến đã dùng: đọc hết các biến cần trước, lỗi do Proxy thì bỏ qua.
    let input;
    try {
      const ext = data.page?.outputFileExtension;
      input = { images: data.images, title: data.title, page: data.page };
      if (ext !== "html" || data.page?.url === false) return undefined;
      if (site.key === "hub") return undefined; // hub tự khai og:image (about) trong head, không sinh ảnh vào output
    } catch {
      return undefined;
    }
    try {
      return await ogImageUrl(input, site);
    } catch (err) {
      if (String(err?.message).includes("Symbol")) return undefined; // lượt dò biến
      throw err;
    }
  },
};
