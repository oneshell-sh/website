import type { APIRoute } from 'astro';
import {
  BENCH_META,
  DIALECT_BENCH_TABS,
  MIN_BAR_PCT,
  PLUGIN_BENCH_METHOD,
  PLUGIN_BENCH_ROWS,
} from '../data/benchmarks';
import { SUITE_METRICS } from '../data/compatibility';
import { SITE } from '../data/site';

export const GET: APIRoute = () => {
  const payload = {
    schema: 'oneshell-benchmarks-summary-v1',
    kind: 'summary_medians_only',
    note: 'Aggregated medians from the official v0.1.1 release benchmark run; per-iteration raw sample logs are not bundled.',
    siteRelease: SITE.releaseTag,
    measuredRelease: BENCH_META.oshVersion,
    commit: BENCH_META.commit,
    method: PLUGIN_BENCH_METHOD,
    meta: BENCH_META,
    minBarPct: MIN_BAR_PCT,
    compute: DIALECT_BENCH_TABS,
    plugins: PLUGIN_BENCH_ROWS,
    compatibility: SUITE_METRICS,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
