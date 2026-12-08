import { readFileSync } from "node:fs";
import { rawDateOf } from "../front-matter.js";

// `date` nguyên văn từ front matter thô của file (YAML đã parse thành Date UTC nên không dùng được — F3).
export const readRawDate = (file) => rawDateOf(readFileSync(file, "utf8"));
