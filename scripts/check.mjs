import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const refs = [...html.matchAll(/(?:src|href)="(assets\/[^" ]+)"/g)].map(m => m[1]);
for (const ref of refs) {
    const file = new URL(ref, root);
    if (!existsSync(file)) throw new Error(`Missing: ${ref}`);
    if (ref.endsWith('.js')) execFileSync(process.execPath, ['--check', file.pathname], { stdio: 'inherit' });
}
console.log(`Checked ${refs.length} local assets.`);
