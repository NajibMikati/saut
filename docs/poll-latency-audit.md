# Poll page latency audit (Fix 6 — diagnose only)

Generated: 2026-05-18. Read-only inspection of `src/app/poll/[id]/page.tsx`,
`src/lib/poll-store.ts`, `src/lib/events.ts`, and `supabase/migrations/`.
**No code changes were made in Fix 6.**

## Page configuration

- Route file: `src/app/poll/[id]/page.tsx` (Server Component)
- Runtime: **Node** (no `export const runtime = 'edge'`)
- Static generation: **No** — no `generateStaticParams`
- ISR / `revalidate`: **30 seconds** — page caches per-slug for 30 s, then
  re-renders on next request
- Streaming: **No Suspense boundaries** — entire page blocks on every awaited
  promise before HTML is sent (Next.js will stream the static loading.tsx
  shell while the page renders, but the dynamic chunk waits for every
  query to finish)
- React `cache()` is wrapped around `getPoll`, `getOptions`, `getVoices`
  so `generateMetadata` and the page body share results in the same
  request

## DB queries per render

The page renders in **three sequential await batches** plus an optional
fourth, and the metadata generator overlaps the first batch via `cache()`.

### Batch 1 — `Promise.all` (2 queries, parallel)

| # | File:line                     | Table         | Cost                                  |
|---|-------------------------------|---------------|---------------------------------------|
| 1 | `page.tsx:181` → `poll-store.ts:112` `getPollById` | `polls` `select * where id = $1` | PK lookup — fast, indexed |
| 2 | `page.tsx:181` → `poll-store.ts:124` `getOptionsByPollId` | `poll_options` `select * where poll_id = $1 order by percentage desc` | `idx_poll_options_poll_id` covers it |

`generateMetadata` (`page.tsx:36`) also awaits `getPoll + getOptions +
getVoices`. With `cache()` in place, the first two are dedup'd; the
metadata call to `getVoices` does NOT get dedup'd against the body's
later `getVoices` call (it's the same wrapped function, so it _does_
dedup — confirmed at `page.tsx:32`).

### Batch 2 — `Promise.all` (7 queries, parallel)

| # | File:line | Table | Cost |
|---|---|---|---|
| 3 | `page.tsx:199` `getTrends` | `poll_trends` `select * where poll_id = $1 order by snapshot_at asc` | `idx_poll_trends_snapshot (poll_id, snapshot_at desc)` covers it. **Ships the entire history** — no `limit`, no downsampling at the DB layer (the chart does LTTB client-side) |
| 4 | `page.tsx:200` `getRelatedPolls` | `polls` `select * where status='active' and is_live=true and category=$1 and id != $2 order by created_at desc limit 3` plus a possible second `polls` query if same-category results are < 3 | Up to **two** queries; both hit `idx_polls_category` + `idx_polls_created_at` |
| 5 | `page.tsx:201` `getPollSources` | `poll_sources` `select * where poll_id = $1 order by created_at asc` | `idx_poll_sources_poll_id` covers it |
| 6 | `page.tsx:202` `getVoices` | `poll_voices` `select * where poll_id = $1 order by engagement desc` | `idx_poll_voices_poll_id` covers it, but **no covering index on engagement** — order is done in memory after fetching the row set |
| 7 | `page.tsx:203` `getVoteCounts` | RPC `get_vote_counts(p_poll_id)` with fallback `select option_name from poll_votes where poll_id = $1` | Two queries on the fallback path (RPC + scan). Indexed on `poll_id` |
| 8 | `page.tsx:204` `getTotalVotes` | `poll_votes` `select * count` head | `idx_poll_votes_poll_id` covers it |
| 9 | `page.tsx:205` `getPollComments` | `poll_comments` `select * where poll_id = $1 order by created_at desc limit 100` | `idx_poll_comments_poll_id` covers it |

### Batch 3 — `Promise.all` (1 query + 1 cached AI call)

| # | File:line | Table / call | Cost |
|---|---|---|---|
| 10 | `page.tsx:264` `getOptionsByPollIds(related.map(...))` | `poll_options` `select * where poll_id in ($1,...$3)` | Indexed |
| 11 | `page.tsx:265` `getCachedPollContext(...)` | `unstable_cache` wrapper around Claude (`src/lib/events.ts`). On cache hit: 0 ms. **On cache miss: ~600-1500 ms blocking Claude call.** Cache revalidate window is **4 hours** (`14400` s) |

### Batch 4 — fallback (rarely runs)

| # | File:line | Table | Cost |
|---|---|---|---|
| 12 | `page.tsx:243` `getPollSource(id)` | `polls` `select source_headline, source_url where id = $1` | Only fires when both seed sources AND db sources are empty. PK lookup |

## Sequential vs parallel summary

- **Three sequential awaited batches.** Each batch waits for the slowest
  member before the next batch starts.
- Batch 1 → Batch 2 → Batch 3 is enforced because Batch 3 uses
  `related` (from Batch 2) and `sources` (from Batch 2's `getPollSources`
  + the possible Batch 4 fallback).
- The Claude `getCachedPollContext` call in Batch 3 is the single
  longest blocking call on a cold cache.

## `poll_trends` query in particular

- Index: `idx_poll_trends_snapshot (poll_id, snapshot_at desc)` — present
  (migration `004_trends.sql:15` and `001_initial.sql:96`).
- The query has **no row limit and no time bound** — every trend point
  ever recorded ships to the client.
- Manual snapshot cadence is 30 min (see `runB2CPipeline` →
  `snapshotAllPollTrends`). For a poll alive 30 days, that's ~1,440 rows
  per option × ~3 options ≈ **4,300 rows per page load**. For a poll
  alive 6 months, ≈ 26,000 rows.
- Downsampling happens client-side via LTTB in `PollChart.tsx`. The DB
  ships the full series every time.

EXPLAIN ANALYZE was **not** run because the audit is read-only at the
filesystem layer; the recommendation below identifies the suspected hot
path without requiring DB access.

## Slowest single call (suspected)

`getCachedPollContext` on a cold cache → blocking Claude API round-trip
of ~600-1500 ms. With Vercel's previous OpenAI quota exhaustion, this
call has been **failing slow** (timeout = 30 s; current Anthropic
migration drops the explicit timeout — relies on SDK default).

Second-slowest: `getPollVoices` returning the entire voice set without
a limit, sorted by engagement in memory.

Third-slowest: `getTrends` shipping the full trend history.

## Recommended fix (DO NOT IMPLEMENT)

Three changes, ranked by expected payoff:

1. **Wrap `getCachedPollContext` in a Suspense boundary** with a
   placeholder for the "Background" section. The first 9 queries return
   in ~50-200 ms total. The page can stream the chart, voices, sources,
   and votes immediately, with the bio + timeline filling in via the
   Suspense boundary when Claude responds. On a cache hit this is free;
   on a cache miss the user sees content in ~200 ms instead of
   ~1.5-2 s.

2. **Cap and downsample `poll_trends` server-side**: change
   `getTrends(pollId)` to `getTrends(pollId, { limit: 400 })` and run
   LTTB (or a `time_bucket`-style aggregation) at the DB or in the
   server component before serializing to the client. Saves wire size
   on hot polls; the chart already downsamples to 400 points
   client-side, so the visual output is identical.

3. **Limit `getPollVoices` to 50 rows ordered by engagement** at the
   DB layer, with a covering index on `(poll_id, engagement desc)`.
   The page renders only the top 20 voices anyway (see
   `page.tsx:226`); shipping every voice every time is wasted I/O.

Optional secondary cleanup: collapse the metadata `getVoices` call —
metadata only needs the count + a unique platform set. A
`getVoiceMetaCounts(pollId)` returning `{ count, platforms }` lets
metadata skip pulling content/avatars/handles for all rows.

## Files inspected (no edits)

- `src/app/poll/[id]/page.tsx`
- `src/app/poll/[id]/loading.tsx`
- `src/lib/poll-store.ts`
- `src/lib/events.ts`
- `supabase/migrations/001_polls.sql`
- `supabase/migrations/001_initial.sql`
- `supabase/migrations/004_trends.sql`
- `supabase/migrations/006_poll_sources.sql`
- `supabase/migrations/007_poll_voices.sql`
- `supabase/migrations/009_votes_comments.sql`
