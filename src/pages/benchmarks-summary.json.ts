import type { APIRoute } from 'astro';
import {
  BENCH_META,
  DIALECT_BENCH_TABS,
  MIN_BAR_PCT,
  PLUGIN_BENCH_METHOD,
  PLUGIN_BENCH_ROWS,
} from '../data/benchmarks';
import { SUITE_METRICS } from '../data/compatibility';
import { BLOOD_META, BLOOD_PEAK_VS_RUST, BLOOD_RACE_DATA } from '../data/blood';
import { SITE } from '../data/site';

export const GET: APIRoute = () => {
  const payload = {
    schema: 'oneshell-benchmarks-summary-v1',
    kind: 'summary_medians_only',
    note: `Aggregated medians from the unified osh ${BENCH_META.oshVersion} release benchmark run; per-iteration raw sample logs are not bundled.`,
    siteRelease: SITE.releaseTag,
    measuredRelease: BENCH_META.oshVersion,
    commit: BENCH_META.commit,
    method: PLUGIN_BENCH_METHOD,
    meta: BENCH_META,
    minBarPct: MIN_BAR_PCT,
    compute: DIALECT_BENCH_TABS,
    plugins: PLUGIN_BENCH_ROWS,
    compatibility: SUITE_METRICS,
    bloodEdition: {
      version: BLOOD_META.versionLabel,
      toolchain: BLOOD_META.toolchain,
      baseline: `Rust osh ${BENCH_META.oshVersion}`,
      governor: 'performance',
      note: `Measured in the same unified Linux x86-64 performance-governor run as the stable ${BENCH_META.oshVersion} suite above.`,
      binarySize: BLOOD_META.binarySize,
      peakVsRust: BLOOD_PEAK_VS_RUST,
      meta: BLOOD_META.benchMeta,
      dialects: BLOOD_RACE_DATA,
    },
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
