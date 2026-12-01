import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SIGNAL_URL as serverSignalUrl } from '../public/config.js';

const [destination, mountPath = '/care/'] = process.argv.slice(2);
if (!destination) throw new Error('Provide the destination directory for the static app.');
if (!/^\/(?:[\w.~%-]+\/)*$/.test(mountPath)) {
  throw new Error('Use a site path such as /care/ or / for the browser agent.');
}

const target = resolve(destination);
const publicFiles = new URL('../public/', import.meta.url);
const signalLink = '../?connect=browser%3Anorthstar-care';
const template = await readFile(new URL('index.html', publicFiles), 'utf8');
// Static hosts can serve the directory index at both /care and /care/.
const page = template
  .replace('<head>', `<head><base href="${mountPath}">`)
  .replace(`href="${serverSignalUrl}"`, `href="${signalLink}"`);

await mkdir(target, { recursive: true });
await cp(publicFiles, target, { recursive: true });
await writeFile(resolve(target, 'index.html'), page);
await writeFile(resolve(target, 'config.js'), `export const MODE='browser';\nexport const SIGNAL_URL='${signalLink}';\n`);

let sourceCommit = null;
let sourceDirty = null;
try {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  const options = { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
  sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], options).trim();
  sourceDirty = Boolean(execFileSync('git', ['status', '--porcelain'], options).trim());
} catch {
  // Source archives can be exported without Git metadata.
}
const buildInfo = { repository: 'https://github.com/singhpoo/northstar-care-agent', sourceCommit, sourceDirty, mode: 'browser', apiKeyRequired: false };
await writeFile(resolve(target, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n');
console.log(`Exported the keyless browser agent to ${target}`);
