import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const html = readFileSync(join(root, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="(assets\/[^" ]+)"/g)].map(m => m[1]);
for (const ref of refs) if (!existsSync(join(root, ref))) throw new Error(`Missing: ${ref}`);
function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? walk(path) : [path];
    });
}
const files = ['assets', 'scripts', 'server'].flatMap(dir => walk(join(root, dir))).filter(path => /\.(?:js|mjs)$/.test(path));
for (const path of files) execFileSync(process.execPath, ['--check', path], { stdio: 'inherit' });
console.log(`Checked ${refs.length} local assets and ${files.length} JavaScript files.`);
