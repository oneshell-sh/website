import type { APIRoute } from 'astro';
import { formatIsoDate, getPublishedPosts } from '../data/blog';
import {
  BENCH_META,
  DIALECT_BENCH_TABS,
  PLUGIN_BENCH_METHOD,
  PLUGIN_BENCH_ROWS,
} from '../data/benchmarks';
import { BLOOD_DIALECT_ORDER, BLOOD_META, BLOOD_RACE_DATA, formatBloodMs } from '../data/blood';
import { COMPAT_EXCLUSIONS, SUITE_METRICS, ZSH_MODULES } from '../data/compatibility';
import { FAQ_ITEMS } from '../data/faq';
import { normalizeCanonicalUrl } from '../data/seo';
import { RELEASE_TARGETS, SITE } from '../data/site';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();

  const sections: string[] = [
    '# OneShell (osh) Full Reference Context',
    '',
    `> ${SITE.description}`,
    '',
    'Note on naming: OneShell (osh at oneshell.sh) is a separate project from Oils for Unix (oils.pub), which also ships a shell named osh.',
    '',
    '## Release and installation',
    `- Version: ${SITE.version} (tag ${SITE.releaseTag})`,
    `- License: ${SITE.license}`,
    `- Binary size: ~${SITE.binarySizeLabel} (Linux x86-64)`,
    `- Source: ${SITE.repoUrl}`,
    `- Release: ${SITE.releasesUrl}`,
    `- Checksums: ${SITE.checksumsUrl}`,
    '- Installer: https://oneshell.sh/install.sh (supports --blood, --uninstall, --dry-run)',
    '- Homebrew: brew tap oneshell-sh/tap && brew trust oneshell-sh/tap && brew install osh',
    '- cargo-binstall: cargo binstall osh && osh install-shims (shims in ~/.cargo/libexec/osh)',
    '- Agent setup: https://oneshell.sh/setup.md',
    '- Agent skill: https://oneshell.sh/SKILL.md',
    '',
    '### Prebuilt targets',
    ...RELEASE_TARGETS.map((t) => `- ${t.target} (${t.platform}): ${t.status} | ${t.downloadUrl}`),
    '',
    '## Stable Rust benchmarks (official v0.1.1 release binary)',
    PLUGIN_BENCH_METHOD,
    '',
    '### Compute and subshells',
    ...DIALECT_BENCH_TABS.flatMap((tab) => [
      `#### ${tab.comparison}`,
      ...tab.groups.map(
        (g) => `- ${g.label}: ${g.oshDisplay} vs ${g.nativeDisplay} (${g.speedup})`,
      ),
    ]),
    '',
    '### Plugins, frameworks, and completions',
    ...PLUGIN_BENCH_ROWS.map(
      (r) =>
        `- ${r.plugin} (${r.workload}): osh ${r.oshWarm} vs ${r.nativeShell} ${r.nativeMs} (${r.delta})`,
    ),
    '',
    `Summary JSON: https://oneshell.sh/benchmarks-summary.json (measured on ${BENCH_META.oshVersion}, commit ${BENCH_META.commit}, site ships ${SITE.releaseTag}).`,
    '',
    '## Compatibility',
    ...SUITE_METRICS.map((m) => `- ${m.suite} (${m.measuredVersion}): ${m.result}. ${m.detail}`),
    '',
    '### Exclusions and known gaps',
    ...COMPAT_EXCLUSIONS.map((e) => `- ${e.item} [${e.status}] (${e.suite}): ${e.reason}`),
    '',
    `### Built-in Zsh modules (${ZSH_MODULES.length})`,
    ZSH_MODULES.map((m) => m.name).join(', '),
    '',
    '## Blood Edition (experimental alpha)',
    `- Version: ${BLOOD_META.versionLabel} (${BLOOD_META.toolchain})`,
    `- Binary size: ${BLOOD_META.binarySize} (LTO full, no LLVM runtime)`,
    `- Repository: ${BLOOD_META.oshRepoUrl}`,
    `- Release: ${BLOOD_META.releaseUrl}`,
    `- Not for production or login shells. Rust osh ${SITE.releaseTag} remains the stable release.`,
    '- Separate run under Linux x86-64 performance governor (median of 9 interleaved runs vs Rust osh 0.1.2). Do not cross-compare raw ms with the stable v0.1.1 powersave suite above.',
    ...BLOOD_DIALECT_ORDER.flatMap((id) => {
      const group = BLOOD_RACE_DATA[id];
      return group.scenes.map(
        (s) =>
          `- ${group.tabLabel} ${s.label}: osh-blood ${formatBloodMs(s.bloodMs)} vs Rust ${formatBloodMs(s.rustMs)} (${s.vsRustRatio} faster) vs ${s.nativeName} ${formatBloodMs(s.nativeMs)} (${s.vsNativeRatio} faster)`,
      );
    }),
    '',
    '## Frequently asked questions',
    ...FAQ_ITEMS.flatMap((item) => [`### ${item.question}`, item.answer, '']),
    '## Blog articles',
    ...posts.flatMap((post) => [
      '---',
      `### ${post.data.title}`,
      `URL: ${normalizeCanonicalUrl(`/blog/${post.id}`)}`,
      `Published: ${formatIsoDate(post.data.pubDate)} | Section: ${post.data.section} | Tags: ${post.data.tags.join(', ')}`,
      `TL;DR: ${post.data.tldr}`,
      '',
      (post.body ?? '').trim(),
      '',
    ]),
  ];

  return new Response(`${sections.join('\n')}\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
