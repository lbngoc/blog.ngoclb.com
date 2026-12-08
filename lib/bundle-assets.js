import { readdirSync, mkdirSync, copyFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";

// Bài dạng page bundle (content/posts/<name>/index.md): copy mọi file không phải .md
// sang thư mục output của bài để giữ URL tài nguyên cũ (`/2024/02/console-delight/x.webp`).
export function copyBundleAssets(results) {
  let count = 0;
  for (const r of results) {
    const input = r.inputPath.replace(/^\.\//, "");
    if (!/^content\/posts\/[^/]+\/index\.md$/.test(input) || !r.outputPath) continue;
    const srcDir = dirname(input);
    const outDir = dirname(r.outputPath);
    const walk = (dir) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (!name.endsWith(".md") && name !== ".DS_Store") {
          const dest = join(outDir, relative(srcDir, p));
          mkdirSync(dirname(dest), { recursive: true });
          copyFileSync(p, dest);
          count++;
        }
      }
    };
    walk(srcDir);
  }
  return count;
}
