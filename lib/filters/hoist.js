// Đưa <style data-hoist> (từ css.inline) lên <head>: layout lấy CSS và phần thân đã bỏ <style> đó.
export const hoistedCss = (html) =>
  [...String(html).matchAll(/<style data-hoist[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1].trim()).join("\n");
export const withoutHoisted = (html) => String(html).replace(/<style data-hoist[^>]*>[\s\S]*?<\/style>/gi, "");
export const hasKatex = (html) => /class="katex/.test(String(html));
