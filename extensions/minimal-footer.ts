import { homedir } from 'node:os';
import { sep } from 'node:path';
import type { ExtensionAPI } from '@earendil-works/pi-coding-agent';
import { truncateToWidth, visibleWidth } from '@earendil-works/pi-tui';

export default function minimalFooter(pi: ExtensionAPI): void {
  pi.on('session_start', (_event, ctx) => {
    if (ctx.mode !== 'tui') return;

    ctx.ui.setFooter((tui, theme, footerData) => ({
      dispose: footerData.onBranchChange(() => tui.requestRender()),
      invalidate() {},
      render(width: number): string[] {
        const home = homedir();
        const cwd = ctx.cwd === home ? '~'
          : ctx.cwd.startsWith(`${home}${sep}`) ? `~${ctx.cwd.slice(home.length)}` : ctx.cwd;
        const branch = footerData.getGitBranch();
        const name = ctx.sessionManager.getSessionName();
        const location = `${cwd}${branch ? ` (${branch})` : ''}${name ? ` • ${name}` : ''}`;
        const usage = ctx.getContextUsage();
        const percent = usage?.percent;
        const window = usage?.contextWindow ?? ctx.model?.contextWindow ?? 0;
        const contextText = `${percent == null ? '?' : `${percent.toFixed(1)}%`}/${Math.round(window / 1000)}k`;
        const contextColor = percent != null && percent > 90 ? 'error'
          : percent != null && percent > 70 ? 'warning' : 'dim';
        const extensionStatuses = footerData.getExtensionStatuses();
        const codex = extensionStatuses.get('codex-rate-limits');
        const context = theme.fg(contextColor, contextText);
        const left = codex ? context + theme.fg('dim', ' · ') + codex : context;
        const model = `${ctx.model?.id ?? 'no-model'} • ${ctx.thinkingLevel}`;
        const padding = ' '.repeat(Math.max(2, width - visibleWidth(left) - visibleWidth(model)));
        const lines = [
          truncateToWidth(theme.fg('dim', location), width),
          truncateToWidth(left + padding + theme.fg('dim', model), width),
        ];
        const statuses = [...extensionStatuses.entries()]
          .filter(([key]) => key !== 'codex-rate-limits')
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([, text]) => text.replace(/[\r\n\t]/g, ' '));
        if (statuses.length) lines.push(truncateToWidth(statuses.join(' '), width));
        return lines;
      },
    }));
  });
}
