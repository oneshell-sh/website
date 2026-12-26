import type { APIRoute } from 'astro';
import { formatIsoDate, getPublishedPosts } from '../data/blog';
import { BENCH_META, PLUGIN_BENCH_METHOD } from '../data/benchmarks';
import { BLOOD_DIALECT_ORDER, BLOOD_RACE_DATA, formatBloodMs } from '../data/blood';
import { COMPAT_EXCLUSIONS, ZSH_MODULES } from '../data/compatibility';
import { FAQ_ITEMS } from '../data/faq';
import {
  buildBloodIntroLines,
  buildCompatLines,
  buildComputeBenchmarkLines,
  buildPluginBenchmarkLines,
  buildReleaseMetaLines,
} from '../data/llmsBlocks';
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
    ...buildReleaseMetaLines(),
    '',
    '### Prebuilt targets',
    ...RELEASE_TARGETS.map((t) => `- ${t.target} (${t.platform}): ${t.status} | ${t.downloadUrl}`),
    '',
    `## Stable Rust benchmarks (official ${BENCH_META.oshVersion} release binary)`,
    PLUGIN_BENCH_METHOD,
    '',
    '### Compute and subshells',
    ...buildComputeBenchmarkLines(false),
    '',
    '### Plugins, frameworks, and completions',
    ...buildPluginBenchmarkLines(false),
    '',
    `Summary JSON: ${SITE.url}/benchmarks-summary.json (measured on ${BENCH_META.oshVersion}, commit ${BENCH_META.commit}, site ships ${SITE.releaseTag}).`,
    '',
    '## Compatibility',
    ...buildCompatLines(true),
    '',
    '### Exclusions and known gaps',
    ...COMPAT_EXCLUSIONS.map((e) => `- ${e.item} [${e.status}] (${e.suite}): ${e.reason}`),
    '',
    `### Built-in Zsh modules (${ZSH_MODULES.length})`,
    ZSH_MODULES.map((m) => m.name).join(', '),
    '',
    '## Blood Edition (experimental alpha)',
    ...buildBloodIntroLines(),
    `- Separate run under Linux x86-64 performance governor (median of 9 interleaved runs vs Rust osh 0.1.2). Do not cross-compare raw ms with the stable ${BENCH_META.oshVersion} powersave suite above.`,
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
