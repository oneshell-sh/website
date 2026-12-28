import {
  DIALECT_BENCH_TABS,
  PLUGIN_BENCH_ROWS,
  shortSpeedup,
} from './benchmarks';
import {
  BLOOD_META,
  BLOOD_PEAK_VS_RUST,
  BLOOD_PILLAR_BARS,
  BLOOD_RACE_DATA,
  formatBloodMs,
} from './blood';
import { SUITE_METRICS } from './compatibility';
import { SITE } from './site';

export function buildReleaseMetaLines(): string[] {
  return [
    `- Version: ${SITE.version} (tag ${SITE.releaseTag})`,
    `- License: ${SITE.license}`,
    `- Binary size: ~${SITE.binarySizeLabel} (Linux x86-64)`,
    `- Source and internals: ${SITE.repoUrl}`,
    `- Checksums: ${SITE.checksumsUrl}`,
    `- Installer: ${SITE.url}/install.sh (supports --blood, --replace, --uninstall, and --dry-run)`,
    '- Homebrew: brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh (Homebrew 6.0+ requires brew trust; shims at $(brew --prefix)/opt/osh/libexec/osh)',
    '- cargo-binstall: cargo binstall osh && osh install-shims (installs binary to ~/.cargo/bin/osh and shims to ~/.cargo/libexec/osh; run osh shims-dir to confirm)',
    `- Agent setup runbook: ${SITE.url}/setup.md`,
    `- Cross-agent skill: ${SITE.url}/SKILL.md`,
    `- Native MCP server: osh mcp [zsh|bash|sh|dash] (stdio JSON-RPC 2.0, MCP 2025-03-26 / 2024-11-05; 4 lazily forked isolated workers; 8 tools: inspect, exec, snapshot, restore, state, snapshots, reset, job; ExecPolicy guards shell dispatch, redirects, write dirs, and network pseudo-devices, not already-allowed executables after execve; docs: ${SITE.url}/docs#mcp and https://github.com/oneshell-sh/osh/blob/main/docs/agent.md)`,
  ];
}

export function buildComputeBenchmarkLines(compact: boolean): string[] {
  return DIALECT_BENCH_TABS.flatMap((tab) => [
    compact ? `- ${tab.comparison}:` : `#### ${tab.comparison}`,
    ...tab.groups.map((g) =>
      compact
        ? `  - ${g.label}: ${g.oshDisplay} vs ${g.nativeDisplay} (${g.speedup})`
        : `- ${g.label}: ${g.oshDisplay} vs ${g.nativeDisplay} (${g.speedup})`,
    ),
  ]);
}

export function buildPluginBenchmarkLines(compact: boolean): string[] {
  return PLUGIN_BENCH_ROWS.map((r) => {
    const workload = compact ? r.workload.toLowerCase() : r.workload;
    const prefix = compact ? '  - ' : '- ';
    return `${prefix}${r.plugin} (${workload}): osh ${r.nativeShell.split(' ')[0]} ${r.oshWarm} vs ${r.nativeShell} ${r.nativeMs} (${r.delta})`;
  });
}

export function buildCompatLines(includeDetail: boolean): string[] {
  return SUITE_METRICS.map((m) =>
    includeDetail
      ? `- ${m.suite} (${m.measuredVersion}): ${m.result}. ${m.detail}`
      : `- ${m.suite} (${m.measuredVersion}): ${m.result}`,
  );
}

export function buildBloodIntroLines(): string[] {
  const dashGlob = BLOOD_PILLAR_BARS[0];
  const zshCalls = BLOOD_RACE_DATA.zsh.scenes[0];
  const startup = BLOOD_PILLAR_BARS[2];

  return [
    `- Alpha release: ${BLOOD_META.versionLabel} (${BLOOD_META.releaseUrl})`,
    `- Blood-language rewrite of OneShell (${BLOOD_META.toolchain}, same dotfiles and multicall shims; Tier-2 x86-64 OSR JIT, Tier-1 VM fallback on ARM64)`,
    `- Source: ${BLOOD_META.oshRepoUrl}`,
    `- Install: curl -fsSL ${SITE.url}/install.sh | bash -s -- --blood (installs to ~/.local/bin/osh with shims; pass --dest and --no-shims for a side-by-side install)`,
    '- Install (Homebrew): brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh-blood',
    `- Binary size: ${BLOOD_META.binarySize} (LTO full, single static binary)`,
    `- Benchmarks (${BLOOD_META.benchMeta}, identical stdout): up to ${BLOOD_PEAK_VS_RUST} faster on Dash glob & trim (${formatBloodMs(dashGlob.bloodMs)} vs ${formatBloodMs(dashGlob.rivalMs)}), ${zshCalls.vsRustRatio} faster on Zsh 50k calls (${formatBloodMs(zshCalls.bloodMs)} vs ${formatBloodMs(zshCalls.rustMs)}, ${shortSpeedup(zshCalls.vsNativeRatio)} vs ${zshCalls.nativeName}), ${startup.delta} faster startup (${formatBloodMs(startup.bloodMs)} vs ${formatBloodMs(startup.rivalMs)})`,
  ];
}
