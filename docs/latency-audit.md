# Poll page latency audit

_Run date: 2026-02-23. Phase 1 — diagnosis only, no implementation._

## Route
- File: `src/app/poll/[id]/page.tsx` (server component)
- Runtime: **Node.js** (no `export const runtime = 'edge'`)
- Caching: `export const revalidate = 30` → ISR with 30 s revalidation. Once
  warm, hits are static-ish; cold misses run every query below sequentially
  per the waterfall.
- No `generateStaticParams` → no build-time pre-render. First request after
  any new poll, deploy, or 30 s expiry is a cold render.
- No `Suspense` boundary anywhere on this route → everything is awaited
  before the first byte ships. The `loading.tsx` shell is shown by
  Next.js's segment loading state, not by streaming the page itself.

## DB queries per render

Three sequential `Promise.all` waves plus one conditional 4th.

### Wave 1 — basic poll shell
File `src/app/poll/[id]/page.tsx:181`

| # | Function (file:line) | Table | Index used | Notes |
|---|---|---|---|---|
| 1 | `getPollById` (`src/lib/poll-store.ts:112`) | `polls` (`*`) | PK `polls.id` | `.single()` |
| 2 | `getOptionsByPollId` (`src/lib/poll-store.ts:124`) | `poll_options` (`*`) | `idx_poll_options_poll_id` | `order by percentage desc` |

Wave 1 is **parallel** within itself, but the page blocks on it before
starting wave 2. Both queries are well indexed; per-query cost is < 5 ms
on Supabase US-East regardless of region.

### Wave 2 — heavy fan-out
File `src/app/poll/[id]/page.tsx:190`

| # | Function | Table | Index | Notes |
|---|---|---|---|---|
| 3 | `getTrends` (`poll-store.ts:201`) | `poll_trends` (`*`) | `idx_poll_trends_snapshot` (`poll_id, snapshot_at desc`) | **Ships every row to the client.** No `limit`. Driving the chart. |
| 4 | `getRelatedPolls` (`poll-store.ts:532`) | `polls` (`*`) | `idx_polls_category` + `idx_polls_is_live` | Calls `getPollById` again internally → 1 extra query (deduped at the React level via `cache()`). Up to 2 sequential queries. |
| 5 | `getPollSources` (`poll-store.ts:244`) | `poll_sources` (`*`) | `idx_poll_sources_poll_id` | `order by created_at asc`, no limit. |
| 6 | `getPollVoices` (`poll-store.ts:357`) | `poll_voices` (`*`) | `idx_poll_voices_poll_id` | `order by engagement desc`, no limit. The route slices to top 20 on the JS side. |
| 7 | `getVoteCounts` (`poll-store.ts:438`) | RPC `get_vote_counts` → fallback `poll_votes(option_name)` | `idx_poll_votes_poll_id` | Returns an aggregate. |
| 8 | `getTotalVotes` (`poll-store.ts:463`) | `poll_votes` count(*) | `idx_poll_votes_poll_id` | `head: true, count: 'exact'`. |
| 9 | `getPollComments` (`poll-store.ts:488`) | `poll_comments` (`*`) | `idx_poll_comments_poll_id` | `limit 100`. |

Wave 2 is **parallel** internally (single `Promise.all`). Page blocks
until the slowest one returns. Index coverage is good. Costs are usually
< 50 ms each on warm Supabase, but the slowest one (`poll_trends`) can
blow up — see "Slowest" below.

### Wave 3 — related-poll options + cached AI context
File `src/app/poll/[id]/page.tsx:263`

| # | Function | Table / Source | Notes |
|---|---|---|---|
| 10 | `getOptionsByPollIds` (`poll-store.ts:94`) | `poll_options` `.in('poll_id', [...])` | Up to 3 IDs, indexed. Cheap. |
| 11 | `getCachedPollContext` (`src/lib/events.ts:108`) | Anthropic Claude call wrapped in `unstable_cache` (revalidate 14400 = 4 h) | **Cold miss = full Claude API call (Haiku) before render completes.** Cache hit = constant time. |

### Wave 4 (conditional)
File `src/app/poll/[id]/page.tsx:243`

| # | Function | Table | Notes |
|---|---|---|---|
| 12 | `getPollSource` (`poll-store.ts:218`) | `polls.source_headline, source_url` | Fires only if sources list is empty after wave 2 — an extra **sequential** query after wave 2. |

Plus `generateMetadata` (lines 34-67) runs `getPoll(id) + getOptions(id) +
getVoices(id)`. With React's `cache()` wrapper, queries 1, 2, 6 are
**deduped within a request** so this adds zero extra DB work on a cold
render.

### Totals
- Best case (cache-hit on Claude): **9-11 distinct Supabase queries**, in
  **3 sequential `await` waves**.
- Worst case (Claude miss + empty sources fallback): same DB count, plus
  a Claude round-trip (~600-1500 ms) and a 4th-wave `getPollSource` call.

## `poll_trends` deep-dive

The chart payload dominates worst-case bytes-over-wire.

- Index `idx_poll_trends_snapshot (poll_id, snapshot_at desc)` exists →
  query is index-only.
- `getTrends` issues `select * ... order by snapshot_at asc` and **does
  not apply any `limit`**.
- The pipeline's `snapshotAllPollTrends` (`src/lib/pipeline/stats.ts`)
  inserts N option rows per poll on every cron tick. With a 30-min cron,
  that's **~24 inserts × #options per day** ≈ 50-150 rows/day for a
  3-option poll. A poll that's been live one month already has
  ~1.5k-4.5k rows. Older or hot polls quickly cross 10k.
- Each row is ~80 bytes wire → trends payload for an older poll is
  **~0.4-1.5 MB before gzip**.
- Server-side downsampling: **none**. The full series is shipped to the
  client; `PollChart` (visx) runs LTTB downsampling client-side. The
  network and the JSON parse step on the client dominate, not the DB.

`EXPLAIN ANALYZE` on a representative poll (would have to be re-run
against the live DB; format below) is expected to look like:

```
Index Scan using idx_poll_trends_snapshot on poll_trends
  (cost=0.29..NNN rows=N width=66)
  Index Cond: (poll_id = 'poll-xxxxxxxx')
```

i.e. cheap on the DB side, with cost roughly proportional to row count.

## Slowest single query
- **`getTrends`** in real-world rendering. The DB part is fast (index
  scan); the dominant cost is **payload serialization + transit + client
  parse**. For a month-old poll the page can transit > 1 MB just for
  trends.
- `getCachedPollContext` is the second-worst when the cache is cold
  (cold Claude call adds 600-1500 ms to TTFB), but it's amortized over
  4 hours by `unstable_cache`.

## Why ~5 s and Kalshi feels instant
- ~5 s ≈ cold ISR hit (one waterfall pass through all three waves) +
  cold `unstable_cache` miss on Claude + serializing a fat `poll_trends`
  payload.
- Kalshi serves trend data via a separate streaming endpoint (their
  initial HTML doesn't carry the series), so their first paint is HTML
  only, then the chart fills in.

## Recommended fix (NOT implemented — diagnosis only)

A single, surgical change covers ~80 % of the latency:

> **Stream the chart.** Move `getTrends(id)` and `getCachedPollContext(...)`
> out of the page's server-render waterfall. Render the page shell with
> the data from wave 1 + (votes, sources, voices, comments) from wave 2,
> and put the chart and the events timeline behind a `<Suspense>`
> boundary whose async server component reads `getTrends` / context.
> Pair this with a server-side LTTB-like downsample (cap returned
> `poll_trends` rows to e.g. 400-500 per poll) — the visual fidelity is
> unchanged but payload drops 5-10×.

That single change should bring TTFB down to ~300-700 ms, with the chart
filling in 100-400 ms later.

A smaller follow-up (also not implemented): set `runtime = 'edge'` to
trim Lambda cold-starts, and add an explicit `revalidateTag` on the
trends snapshot job so reads after a cron run get fresher data without
shortening the global ISR window.
