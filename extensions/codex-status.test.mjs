import assert from 'node:assert/strict';
import { test } from 'node:test';
import codexStatus from './codex-status.ts';

for (const [label, additional, expected] of [
  ['null additional limits', null, /Weekly limit:/],
  ['populated additional limits', [{ limit_name: 'Extra', rate_limit: { primary_window: { used_percent: 30 } } }], /Extra 5h limit:/],
  ['malformed additional limits', [false], /unsupported usage payload/],
]) {
  test(`usage command handles ${label}`, async (t) => {
    const payload = {
      plan_type: 'plus',
      rate_limit: {
        primary_window: { used_percent: 20 },
        secondary_window: { used_percent: 40 },
      },
      additional_rate_limits: additional,
    };
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(payload)));
    const commands = new Map();
    codexStatus({
      registerCommand(name, command) { commands.set(name, command); },
      on() {},
    });
    const claims = Buffer.from(JSON.stringify({ chatgpt_account_id: 'test-account' })).toString('base64url');
    const statuses = [];
    const notifications = [];
    const ctx = {
      hasUI: true,
      model: { provider: 'openai-codex' },
      modelRegistry: {
        async getProviderAuth() { return { auth: { apiKey: `test.${claims}.test` } }; },
      },
      ui: {
        theme: {
          fg(color, text) { return color === 'dim' ? `\x1b[90m${text}\x1b[39m` : text; },
        },
        setStatus(_key, value) { statuses.push(value); },
        notify(text, level) { notifications.push({ text, level }); },
      },
    };
    await commands.get('codex-status').handler('', ctx);
    assert.match(notifications[0].text, expected);
    assert.match(statuses[0], /^\x1b\[90m.*\x1b\[39m$/);
    if (label === 'malformed additional limits') {
      assert.equal(notifications[0].level, 'error');
    } else {
      assert.equal(notifications[0].level, 'info');
      assert.equal(statuses[0], '\x1b[90m20% used\x1b[39m');
    }
  });
}
