// Zero-dependency static build.
// Reads content/*.json + src/templates and writes a ready-to-host site to dist/.
// Run: node build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages } from './src/templates/pages.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'dist');
const read = (p) => readFileSync(join(root, p), 'utf8');

const site = JSON.parse(read('content/site.json'));
const projects = JSON.parse(read('content/projects.json'));

// Basic content validation so a typo in the JSON fails loudly instead of shipping a broken page.
const slugs = new Set();
for (const p of projects) {
  for (const k of ['slug', 'title', 'category', 'cover', 'images']) {
    if (!p[k]) throw new Error(`projects.json: "${p.slug || p.title}" is missing "${k}"`);
  }
  if (slugs.has(p.slug)) throw new Error(`projects.json: duplicate slug "${p.slug}"`);
  slugs.add(p.slug);
  for (const img of [p.cover, ...p.images]) {
    if (!existsSync(join(root, 'src/assets/img/projects', img))) {
      throw new Error(`projects.json: image not found for "${p.slug}": ${img}`);
    }
  }
}

// On Vercel, pages are served without ".html" (cleanUrls). Locally / in previews we keep the extension.
const clean = !!process.env.VERCEL;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(root, 'src/assets'), join(out, 'assets'), { recursive: true });
// Standalone static sites (e.g. the Behind the Seams campaign) are copied as they are.
if (existsSync(join(root, 'src/static'))) cpSync(join(root, 'src/static'), out, { recursive: true });

const svg = (name) => read(`src/assets/svg/${name}.svg`);
const ctx = { site, projects, clean, svg };

let count = 0;
for (const page of pages(ctx)) {
  const file = join(out, page.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page.html);
  count++;
}
console.log(`Built ${count} pages → dist/ (${clean ? 'clean URLs' : '.html links'})`);
