import type { APIRoute } from 'astro';
import { getPublishedPosts } from '../data/blog';
import { normalizeCanonicalUrl } from '../data/seo';
import { BENCH_META } from '../data/benchmarks';
import {
  buildBloodIntroLines,
  buildCompatLines,
  buildComputeBenchmarkLines,
  buildPluginBenchmarkLines,
  buildReleaseMetaLines,
} from '../data/llmsBlocks';
import { COMPAT_TOOLS, RELEASE_TARGETS, SITE } from '../data/site';
import { ZSH_MODULES } from '../data/compatibility';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();
  const targetList = RELEASE_TARGETS.map((item) => item.target).join(', ');

  const lines: string[] = [
    `# ${SITE.name} (${SITE.shortName})`,
    '',
    '> Keep your dotfiles. Lose the lag. One drop-in binary for Zsh, Bash, POSIX sh, and dash.',
    '',
    '## Release',
    ...buildReleaseMetaLines(),
    `- Prebuilt assets in ${SITE.releaseTag}: ${targetList} (older Linux distros build from source)`,
    '- Default login shell: run osh login-shell set zsh (or bash) and osh login-shell revert to roll back safely; never register bare osh',
    '',
    `## Benchmarks (official osh ${BENCH_META.oshVersion} release binary, tag ${BENCH_META.oshVersion}, commit ${BENCH_META.commit}, ${BENCH_META.buildProfile}, ${BENCH_META.host}, ${BENCH_META.mode.toLowerCase()}, ${BENCH_META.sampling.toLowerCase()}, ${BENCH_META.baselines.posix}, apples-to-apples dialect pairs)`,
    ...buildComputeBenchmarkLines(true),
    '- Plugins (warm startup, osh vs native shell):',
    ...buildPluginBenchmarkLines(true),
    '',
    '## Compatibility',
    ...buildCompatLines(false),
    `- ${ZSH_MODULES.length} standard Zsh modules built in`,
    `- Interactive PTY verified tools: ${COMPAT_TOOLS.join(', ')}`,
    '- Management commands: osh login-shell [status|set|revert], osh doctor, osh cache status, osh cache clear (OSH_TERM_INTEGRATION=0 disables terminal sync frames and prompt markers)',
    '',
    '## Blood Edition',
    ...buildBloodIntroLines(),
    '- Verified unit tests: 1,108/1,108 passed',
    '- Compatibility: 65/65 POSIX differential, 86/86 GNU Bash 5.3, 1,454/1,454 Zsh 5.9.3 differential (384 env skips; 60 pass, 1 skip, 4 tracked upstream)',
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
