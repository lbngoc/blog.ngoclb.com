import { wordCount } from "./toc.js";

// 200 từ/phút, tối thiểu 1 phút.
export const readingTime = (html) => Math.max(1, Math.ceil(wordCount(html) / 200));
