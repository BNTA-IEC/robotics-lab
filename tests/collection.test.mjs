import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, relative, resolve, sep} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const labs = ['robot-arm-lab', 'six-axis-agent', 'home-helper-lab'];
const read = path => readFileSync(join(root, path), 'utf8');
const files = dir => readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
  if (entry.name === '.git' || entry.name === 'node_modules') return [];
  const path = join(dir, entry.name);
  return entry.isDirectory() ? files(path) : [relative(root, path).split(sep).join('/')];
});

test('each project opens from the hub and links back through the BNTA tree', () => {
  const hub = read('index.html');
  assert.match(hub, /<header>[\s\S]*?<img src="assets\/bnta-tree.png"[^>]*alt="BNTA tree"/);
  assert.match(hub, /Robot Arm Lab/);
  assert.doesNotMatch(hub, /beginner-3axis/);
  for (const lab of labs) {
    assert.ok(hub.includes('href="./' + lab + '/"'), lab);
    const html = read(lab + '/index.html');
    const header = html.match(/<header[^>]*>([\s\S]*?)<\/header>/)[1];
    assert.match(header, /<a [^>]*href="\.\.\/"[^>]*>\s*<img [^>]*src="\.\.\/assets\/bnta-tree.png"/);
    assert.match(html, /rel="icon"[^>]+href="\.\.\/assets\/bnta-tree.png"/);
  }
});

test('existing classroom links retain the language and fragment under a renamed fork', () => {
  const redirect = read('beginner-3axis/index.html');
  assert.match(redirect, /location\.replace\('\.\.\/robot-arm-lab\/' \+ location\.search \+ location\.hash\)/);
  assert.ok(redirect.includes('href="../robot-arm-lab/"'));
});

test('static references exist under the case-sensitive Pages subpath', () => {
  const paths = new Set(files(root));
  for (const file of paths) {
    if (!/\.(html|m?js)$/.test(file) || file.includes('vendor/') || file.startsWith('tests/')) continue;
    const resource = new URL(file, 'https://example.org/robotics-lab/');
    const pattern = /(?:\bfrom\s*|\bimport\s*\(?\s*|\bnew URL\(\s*|\b(?:src|href)=)["'](\.{0,2}\/[^"'?#$]+|[\w.-]+\/[\w./-]+)["']/g;
    for (const [, name] of read(file).matchAll(pattern)) {
      const path = new URL(name, resource).pathname;
      assert.ok(path.startsWith('/robotics-lab/'), file + ' → ' + name);
      const target = path.slice('/robotics-lab/'.length) + (path.endsWith('/') ? 'index.html' : '');
      assert.ok(paths.has(target), file + ' → ' + target);
    }
  }
  for (const file of ['.nojekyll','assets/bnta-tree.png','home-helper-lab/media/tutorial-home-helper.mp4','home-helper-lab/vendor/manifold.wasm']) {
    assert.ok(existsSync(resolve(root, file)), file);
  }
});

test('the student site excludes classroom submissions and server files', () => {
  for (const file of files(root)) {
    assert.doesNotMatch(file, /(^|\/)(review|private|present|presentation-recordings|gateway|server)(\/|$)|(^|\/)\.env/i);
    if (file.startsWith('home-helper-lab/')) assert.doesNotMatch(file, /\.json$/i);
  }
});
