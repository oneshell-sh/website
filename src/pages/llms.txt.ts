import type { APIRoute } from 'astro';
import { getPublishedPosts } from '../data/blog';
import { normalizeCanonicalUrl } from '../data/seo';
import {
  BENCH_META,
  DIALECT_BENCH_TABS,
  PLUGIN_BENCH_ROWS,
  shortSpeedup,
} from '../data/benchmarks';
import {
  BLOOD_META,
  BLOOD_PEAK_VS_RUST,
  BLOOD_PILLAR_BARS,
  BLOOD_RACE_DATA,
  formatBloodMs,
} from '../data/blood';
import { COMPAT_TOOLS, RELEASE_TARGETS, SITE } from '../data/site';
import { SUITE_METRICS, ZSH_MODULES } from '../data/compatibility';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const targetList = RELEASE_TARGETS.map((item) => item.target).join(', ');

  const computeLines = DIALECT_BENCH_TABS.flatMap((tab) => [
    `- ${tab.comparison}:`,
    ...tab.groups.map(
      (g) => `  - ${g.label}: ${g.oshDisplay} vs ${g.nativeDisplay} (${g.speedup})`,
    ),
  ]);

  const pluginLines = PLUGIN_BENCH_ROWS.map(
    (r) =>
      `- ${r.plugin} (${r.workload.toLowerCase()}): osh ${r.nativeShell.split(' ')[0]} ${r.oshWarm} vs ${r.nativeShell} ${r.nativeMs} (${r.delta})`,
  );

  const compatLines = SUITE_METRICS.map(
    (m) => `- ${m.suite} (${m.measuredVersion}): ${m.result}`,
  );

  const dashGlob = BLOOD_PILLAR_BARS[0];
  const zshCalls = BLOOD_RACE_DATA.zsh.scenes[0];
  const startup = BLOOD_PILLAR_BARS[2];

  const lines: string[] = [
    `# ${SITE.name} (${SITE.shortName})`,
    '',
    '> Keep your dotfiles. Lose the lag. One drop-in binary for Zsh, Bash, POSIX sh, and dash.',
    '',
    '## Release',
    `- Version: ${SITE.version} (tag ${SITE.releaseTag})`,
    `- Prebuilt assets in ${SITE.releaseTag}: ${targetList} (older Linux distros build from source)`,
    `- License: ${SITE.license}`,
    `- Binary size: ~${SITE.binarySizeLabel} (Linux x86-64)`,
    `- Source and internals: ${SITE.repoUrl}`,
    `- Checksums: ${SITE.checksumsUrl}`,
    `- Installer: ${SITE.url}/install.sh (supports --blood, --replace, --uninstall, and --dry-run)`,
    `- Agent setup runbook: ${SITE.url}/setup.md`,
    `- Cross-agent skill: ${SITE.url}/SKILL.md`,
    '- Homebrew: brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh (Homebrew 6.0+ requires brew trust; shims at $(brew --prefix)/opt/osh/libexec/osh)',
    '- cargo-binstall: cargo binstall osh && osh install-shims (installs binary to ~/.cargo/bin/osh and shims to ~/.cargo/libexec/osh; run osh shims-dir to confirm)',
    '- Default login shell: run osh login-shell set zsh (or bash) and osh login-shell revert to roll back safely; never register bare osh',
    '',
    `## Benchmarks (official osh ${BENCH_META.oshVersion} release binary, tag ${BENCH_META.oshVersion}, commit ${BENCH_META.commit}, ${BENCH_META.buildProfile}, ${BENCH_META.host}, ${BENCH_META.mode.toLowerCase()}, ${BENCH_META.sampling.toLowerCase()}, ${BENCH_META.baselines.posix}, apples-to-apples dialect pairs)`,
    ...computeLines,
    '- Plugins (warm startup, osh vs native shell):',
    ...pluginLines.map((line) => `  ${line}`),
    '',
    '## Compatibility',
    ...compatLines,
    `- ${ZSH_MODULES.length} standard Zsh modules built in`,
    `- Interactive PTY verified tools: ${COMPAT_TOOLS.join(', ')}`,
    '- Management commands: osh login-shell [status|set|revert], osh doctor, osh cache status, osh cache clear (OSH_TERM_INTEGRATION=0 disables terminal sync frames and prompt markers)',
    '',
    '## Blood Edition',
    `- Experimental alpha: ${BLOOD_META.versionLabel} (${BLOOD_META.releaseUrl}); not for production or login shells (Rust osh ${SITE.releaseTag} remains the stable release)`,
    `- Blood-language rewrite of OneShell (${BLOOD_META.toolchain}, same dotfiles and multicall shims; Tier-2 x86-64 OSR JIT, Tier-1 VM fallback on ARM64)`,
    `- Source: ${BLOOD_META.oshRepoUrl}`,
    `- Install (isolated default): curl -fsSL ${SITE.url}/install.sh | bash -s -- --blood (installs to ~/.local/opt/osh-blood/bin/osh with --no-shims; pass --dest "$HOME/.local/bin" --replace to overwrite)`,
    '- Install (Homebrew): brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh-blood',
    `- Binary size: ${BLOOD_META.binarySize} (LTO full, no LLVM dependency)`,
    '- Verified unit tests: 1,108/1,108 passed',
    '- Compatibility: 65/65 POSIX differential, 86/86 GNU Bash 5.3, 1,454/1,454 Zsh 5.9.3 differential (384 env skips; 60 pass, 1 skip, 4 tracked upstream)',
    `- Benchmarks (${BLOOD_META.benchMeta}, identical stdout): up to ${BLOOD_PEAK_VS_RUST} faster on Dash glob & trim (${formatBloodMs(dashGlob.bloodMs)} vs ${formatBloodMs(dashGlob.rivalMs)}), ${zshCalls.vsRustRatio} faster on Zsh 50k calls (${formatBloodMs(zshCalls.bloodMs)} vs ${formatBloodMs(zshCalls.rustMs)}, ${shortSpeedup(zshCalls.vsNativeRatio)} vs ${zshCalls.nativeName}), ${startup.delta} faster startup (${formatBloodMs(startup.bloodMs)} vs ${formatBloodMs(startup.rivalMs)})`,
    '- Formal verification: 5 TLA+ specs (11 mutants via everystate), 8 pkg/verify Spec.conform suites (23 mutants)',
    '',
    '## Blog',
    ...posts.map(
      (post) =>
        `- ${post.data.title}: ${normalizeCanonicalUrl(`/blog/${post.id}`)} (${post.data.section.toLowerCase()} | ${post.data.description})`,
    ),
    '',
    '## Pages',
    `- ${SITE.url}/`,
    `- ${SITE.url}/benchmarks`,
    `- ${SITE.url}/benchmarks-summary.json`,
    `- ${SITE.url}/blog`,
    `- ${SITE.url}/blood`,
    `- ${SITE.url}/docs`,
    `- ${SITE.url}/docs#replace-shell`,
    `- ${SITE.url}/docs#faq`,
    `- ${SITE.url}/rss.xml`,
    `- ${SITE.url}/llms-full.txt`,
    `- ${SITE.url}/setup.md`,
    `- ${SITE.url}/SKILL.md`,
    '',
  ];

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
