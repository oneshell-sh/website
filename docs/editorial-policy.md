# Editorial Policy and Content Gates

This document defines the surface-tiered editorial contract, deterministic CI gates, and reusable author/reviewer prompts for OneShell public web pages and engineering blog posts.

## 1. Surface-tier contract

Write for the destination surface. Do not dump internal audit reports, CI logs, or benchmark environment footnotes onto human-facing pages.

| Surface | Paths | Reader goal | Required | Excluded (move to Reference) |
| --- | --- | --- | --- | --- |
| **Landing** | `/`, `/blood` | What does it do for me? | Outcome, one credible number, next action, material safety warning | Commit hashes, test/mutant/skip counts, CPU/governor/sampling dumps, internal module names |
| **Blog** | `src/content/blog/*.md` | Why was it built this way? | Thesis, concrete mechanism, tradeoff or failure, linked evidence | Raw CI tables, LOC/file inventories, repeated disclaimers, multi-condition benchmark dumps |
| **Reference** | `/docs`, `/benchmarks` | How do I verify or reproduce? | Exact commands, prerequisites, full methodology, compatibility notes, recovery | Marketing slogans |
| **Machine** | `/llms.txt`, `/llms-full.txt`, `/benchmarks-summary.json` | What are the canonical facts? | Generated directly from source-of-truth data | Hand-written duplicate numbers |

Two rules apply across every tier:
- Keep limitations that change what the reader should do (for example, "do not set `osh-blood` as your default login shell yet"), stated once where the decision happens.
- Blog posts are dated snapshots: never silently relabel historical benchmark results with a newer release tag, and always keep published install commands working against current `install.sh`.

## 2. Deterministic CI gates

`scripts/verify-content.mjs` runs inside `bun run verify` and is regression-tested by `scripts/test-verify-content.mjs`.

| Rule ID | Scope | Blocks when |
| --- | --- | --- |
| `CMD-01` | Blog, `public/setup.md`, `public/SKILL.md` | A published `install.sh` command contradicts its stated isolation intent or subsequent `/osh` path (verified via `install.sh --dry-run` in an isolated temp `HOME`) |
| `PLACE-01` | Landing, Blog | A commit hash (`commit <hex>`) appears outside `## Methodology` or URLs |
| `PLACE-02` | Landing (1+), Blog (3+) | A single paragraph mixes multiple benchmark-condition categories (CPU, governor, sampling, warmup, threads, build profile) outside `## Methodology` |
| `META-01` | Landing HTML, Blog frontmatter (`description`, `tldr`, `keyFacts`) | Summaries contain audit/inventory jargon, mutant/skip counts, commit hashes, or benchmark conditions; landing cards exceed `.pillar-desc <= 160` or `.deck-meta <= 80` |
| `INV-01` | Blog prose/tables | A single line mixes 2+ repository inventory categories (file count, line count, mutant count, env skip, `.ztst` filenames, CI gate counts) outside `## Methodology` |

Exempt a legitimate sentence with a reasoned comment on the line immediately above it:

```markdown
<!-- content-allow PLACE-02: governor is the subject of this section -->
```

## 3. Reusable prompts

### Authoring prompt

```text
Before drafting, state: SURFACE (landing|blog|reference|machine), READER,
THESIS (one sentence), and the DECISION or SURPRISE worth reading.

- Lead with consequence, then mechanism, then evidence.
- Every number must support the sentence it sits in; otherwise link to it.
- Blog posts explain at least one rejected option, failure, or tradeoff.
- Summarize test setup in one sentence and link to full methodology.
- State a limitation once, where it changes what the reader should do.
- Keep commit hashes, file/line counts, test inventories, mutant counts, and
  skip lists out of narrative prose, TL;DRs, and key facts.
- Verify commands against current script behavior. Distinguish current
  releases from historical measurements.
- If evidence is missing, narrow the claim instead of adding a disclaimer.

Human voice (anti-brochure):
- Vary sentence length. Open with the problem, surprise, or decision, not a
  feature inventory.
- Explain why an abstraction exists instead of listing six trait names or struct
  fields in parentheses.
- Avoid forced Rule-of-Three lists, bold-label numbered lists ("1. **Foo.**"),
  and press-release sign-offs.
- Never invent anecdotes or unverified numbers to fake personality; ground voice
  in real engineering tradeoffs.
```

### Independent editorial review prompt

```text
Act as a skeptical senior engineer and developer-tools editor.
Inputs: surface, rendered output, source Markdown, canonical facts, command
contracts, and evidence links.

BLOCK immediately if any is true:
1. A command, path, version, or number contradicts the source of truth.
2. A comparison mixes incompatible units, versions, or counting methods.
3. A claim is stronger than its evidence (e.g. "prove", "all", "zero").
4. A limitation affecting user safety is missing or buried.

Deletion test for every suspicious detail:
"If I delete this, does the reader lose understanding or only reassurance?"
Only reassurance -> MOVE to reference or CUT.
Do NOT flag code, thresholds, or invariants that explain a design decision.

Blog rubric (informational, never offsets a BLOCK):
- THESIS: one clear idea, not a feature inventory.
- MECHANISM: explains why it works, not only what exists.
- TRADEOFF: shows a real cost, failure, or rejected option.
- EVIDENCE: numbers support claims; provenance is linked accurately.
- VOICE: engineer explaining, not an auditor defending (flag brochure tone,
  bold-label laundry lists, and uniform robotic cadence).

Output: file:line | BLOCK/FIX/MOVE/CUT/QUALIFY/KEEP | reason | replacement
Name at least one passage worth keeping.
```
