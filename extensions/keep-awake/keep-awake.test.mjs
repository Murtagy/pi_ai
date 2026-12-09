import { execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import keepAwake from './index.ts';

// Check this process's assertion, independent of other apps or Pi sessions.
async function expectAssertion(expected) {
  for (let i = 0; i < 30; i++) {
    const assertions = execFileSync('/usr/bin/pmset', ['-g', 'assertions'], { encoding: 'utf8' });
    const own = assertions.split(/\n(?=\s*pid \d+\()/).some(block =>
      /\(caffeinate\).*PreventUserIdleSystemSleep/.test(block) &&
      new RegExp(`Created for PID: ${process.pid}\\b`).test(block));
    if (own === expected) return;
    await delay(50);
  }
  assert.fail(`Expected this session's idle-sleep assertion to be ${expected}`);
}

test('hold during work, release during human waits and after settlement or shutdown', { skip: process.platform !== 'darwin' }, async t => {
  const hooks = new Map();
  keepAwake({ on: (name, handler) => hooks.set(name, handler) });
  const emit = (name, event = {}) => hooks.get(name)(event, { ui: { notify: console.warn } });
  t.after(() => emit('session_shutdown'));
  await expectAssertion(false);
  emit('agent_start');
  await expectAssertion(true);
  emit('ui_prompt_start');
  await expectAssertion(false);
  emit('ui_prompt_end');
  await expectAssertion(true);
  const bash = (toolCallId, command) => emit('tool_execution_start', { toolCallId, toolName: 'bash', args: { command } });
  bash('review', 'cd /tmp/worktree && plannotator review --git --diff-type staged --json');
  await expectAssertion(false);
  bash('build', 'make test');
  await expectAssertion(true);
  emit('tool_execution_end', { toolCallId: 'build' });
  await expectAssertion(false);
  emit('tool_execution_end', { toolCallId: 'review' });
  await expectAssertion(true);
  emit('agent_settled');
  await expectAssertion(false);
  emit('agent_start');
  await expectAssertion(true);
  emit('session_shutdown');
  await expectAssertion(false);
});
