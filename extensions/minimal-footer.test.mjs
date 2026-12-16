import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

let piEntry;
try { piEntry = fileURLToPath(import.meta.resolve('@earendil-works/pi-coding-agent')); }
catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
  const cli = realpathSync(execFileSync('which', ['pi'], { encoding: 'utf8' }).trim());
  for (let dir = dirname(cli); dir !== dirname(dir); dir = dirname(dir)) {
    try {
      const manifest = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'));
      if (manifest.name === '@earendil-works/pi-coding-agent') { piEntry = join(dir, manifest.main); break; }
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  if (!piEntry) throw new Error('Tests require Pi installed');
}
const { loadExtensions } = await import(pathToFileURL(join(dirname(piEntry), 'core/extensions/loader.js')).href);

test('minimal footer keeps session, context, model and statuses while omitting billing totals', async () => {
  const loaded = await loadExtensions([fileURLToPath(new URL('./minimal-footer.ts', import.meta.url))], process.cwd());
  assert.deepEqual(loaded.errors, []);
  let factory;
  const ctx = {
    mode: 'tui',
    cwd: join(homedir(), 'project'),
    model: { id: 'test-model', contextWindow: 500000 },
    thinkingLevel: 'medium',
    sessionManager: { getSessionName: () => 'Booking cleanup' },
    getContextUsage: () => ({ percent: 26, contextWindow: 500000 }),
    ui: { setFooter(value) { factory = value; } },
  };
  for (const handler of loaded.extensions[0].handlers.get('session_start')) await handler({}, ctx);
  let refresh;
  let renders = 0;
  let disposed = false;
  const statuses = new Map([['codex-rate-limits', '19% used']]);
  const component = factory({ requestRender() { renders++; } }, {
    fg(color, text) { return color === 'dim' ? text : `<${color}>${text}</${color}>`; },
  }, {
    getGitBranch: () => 'main',
    getExtensionStatuses: () => statuses,
    onBranchChange(callback) { refresh = callback; return () => { disposed = true; }; },
  });
  assert.deepEqual(component.render(60).map(line => line.trim().replace(/ {2,}/g, ' | ')), [
    '~/project (main) • Booking cleanup',
    '26.0%/500k · 19% used | test-model • medium',
  ]);
  for (const width of [10, 30]) assert.ok(component.render(width).every(line => stripVTControlCharacters(line).length <= width));
  ctx.getContextUsage = () => ({ percent: 95, contextWindow: 500000 });
  assert.match(component.render(60)[1], /<error>95.0%\/500k<\/error>/);
  statuses.delete('codex-rate-limits');
  assert.equal(component.render(60).length, 2);
  assert.doesNotMatch(component.render(60).join('\n'), /used| · /);
  statuses.set('other-extension', 'Other status');
  assert.equal(component.render(60)[2], 'Other status');
  refresh();
  assert.equal(renders, 1);
  component.dispose();
  assert.equal(disposed, true);
});
