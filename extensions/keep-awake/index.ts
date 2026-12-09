import { spawn, type ChildProcess } from "node:child_process";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

// Only classify standalone review commands (optionally run from another worktree).
// A shell script that also builds or tests should retain its sleep assertion.
function isReviewCommand(command: unknown): boolean {
  if (typeof command !== "string") return false;
  const invocation = command.trim().replace(/^cd[ \t]+[^;&|`$<>\n]+[ \t]*&&[ \t]*/, "");
  return /^(?:[^\s;&|`$<>]*\/)?plannotator[ \t]+(?:review|annotate|annotate-last|last)(?:[ \t]+[^;&|`$<>\n]*)?$/.test(invocation);
}

export default function keepAwake(pi: ExtensionAPI) {
  if (process.platform !== "darwin") return;

  let running = false;
  let prompting = false;
  let assertion: ChildProcess | undefined;
  const tools = new Map<string, boolean>(); // true while this call is a review wait

  function update(ctx: ExtensionContext) {
    const onlyReviews = tools.size > 0 && ![...tools.values()].includes(false);
    if (!running || prompting || onlyReviews) {
      assertion?.kill();
      assertion = undefined;
      return;
    }
    if (assertion) return;

    // -w also releases the assertion if Pi dies without a shutdown event.
    const child = spawn("/usr/bin/caffeinate", ["-i", "-w", String(process.pid)], { stdio: "ignore" });
    assertion = child;
    child.unref();
    child.once("error", (error) => ctx.ui.notify(`Cannot prevent idle sleep: ${error.message}`, "warning"));
    child.once("close", () => {
      if (assertion === child) assertion = undefined;
    });
  }

  pi.on("agent_start", (_, ctx) => {
    running = true;
    update(ctx);
  });
  pi.on("ui_prompt_start", (_, ctx) => {
    prompting = true;
    update(ctx);
  });
  pi.on("ui_prompt_end", (_, ctx) => {
    prompting = false;
    update(ctx);
  });
  pi.on("tool_execution_start", (event, ctx) => {
    tools.set(event.toolCallId, event.toolName === "bash" && isReviewCommand(event.args?.command));
    update(ctx);
  });
  pi.on("tool_execution_end", (event, ctx) => {
    tools.delete(event.toolCallId);
    update(ctx);
  });

  function stop(_: unknown, ctx: ExtensionContext) {
    running = false;
    tools.clear();
    update(ctx);
  }
  pi.on("agent_settled", stop);
  pi.on("session_shutdown", stop);
}
