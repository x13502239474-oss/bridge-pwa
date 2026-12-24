import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');

test('dist/index.html exists with title and subpath-safe relative asset paths', () => {
  const indexPath = path.join(distDir, 'index.html');
  assert.ok(fs.existsSync(indexPath), 'Expected dist/index.html to exist');

  const html = fs.readFileSync(indexPath, 'utf8');
  assert.match(html, /<html/i, 'Entry HTML must contain <html> tag');
  assert.match(html, /<title>[^<]+<\/title>/i, 'Entry HTML must have a non-empty <title>');
  // Ensure Vite built relative ./assets paths rather than root-absolute /assets/
  assert.doesNotMatch(html, /(src|href)="\/assets\//, 'Built HTML must not use root-absolute /assets/ paths');
  assert.doesNotMatch(html, /(src|href)="\/icons\//, 'Built HTML must not use root-absolute /icons/ paths');
});

test('PWA manifest.webmanifest is valid JSON and referenced icons exist in dist/', () => {
  const manifestPath = path.join(distDir, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'Expected dist/manifest.webmanifest to exist');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.ok(manifest.name && manifest.short_name, 'Manifest must define name and short_name');
  assert.equal(manifest.display, 'standalone', 'Manifest display should be standalone');
  assert.equal(manifest.start_url, './', 'Manifest start_url must be relative ./ for subpath hosting');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'Manifest must include PWA icons');

  for (const icon of manifest.icons) {
    const rel = icon.src.replace(/^\.\//, '');
    const iconFile = path.join(distDir, rel);
    assert.ok(fs.existsSync(iconFile), `Manifest icon missing in dist/: ${icon.src}`);
  }
});

test('PWA Service Worker dist/sw.js is generated and non-empty', () => {
  const swPath = path.join(distDir, 'sw.js');
  assert.ok(fs.existsSync(swPath), 'Expected dist/sw.js to exist');
  const stats = fs.statSync(swPath);
  assert.ok(stats.size > 100, 'Expected dist/sw.js to be non-empty');
});
