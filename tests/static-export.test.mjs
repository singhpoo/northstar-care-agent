import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('the exported agent loads its own files and connects to Signal on clean directory URLs', async t => {
  const target = await mkdtemp(join(tmpdir(), 'northstar-export-'));
  t.after(() => rm(target, { recursive: true, force: true }));
  const exporter = fileURLToPath(new URL('../scripts/export-static.mjs', import.meta.url));
  execFileSync(process.execPath, [exporter, target], { encoding: 'utf8' });
  const html = await readFile(join(target, 'index.html'), 'utf8');
  const baseHref = html.match(/<base href="([^"]+)"/)?.[1];
  const script = html.match(/<script type="module" src="([^"]+)"/)[1];
  const stylesheet = html.match(/<link rel="stylesheet" href="([^"]+)"/)[1];
  const signal = html.match(/<a class="signal-link" href="([^"]+)"/)[1];
  const origin = 'https://signal.example';

  for (const path of ['/care', '/care/', '/care/index.html']) {
    const documentUrl = new URL(path, origin);
    const base = baseHref ? new URL(baseHref, documentUrl) : documentUrl;
    assert.equal(new URL(script, base).href, origin + '/care/app.js');
    assert.equal(new URL(stylesheet, base).href, origin + '/care/styles.css');
    assert.equal(new URL(signal, base).href, origin + '/?connect=browser%3Anorthstar-care');
  }
});
