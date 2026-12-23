# Lab 03 — Retrieval playground (M3)

Run after hybrid retrieval ships. Goal: **10 queries**, record hit@5 (expected slug in top 5).

## Setup

```bash
cd backend && pnpm chatbot:ingest
# use admin playground or API with debug=true (M3)
```

## Results table

| # | Query | Expected slug(s) | Hit@5? (Y/N) | Notes (vector / keyword / rerank) |
|---|-------|------------------|--------------|-------------------------------------|
| 1 | Everest Classic max altitude | everest-classic-trek | | |
| 2 | How many days Annapurna Circuit | | | |
| 3 | Best month for Upper Mustang | | | |
| 4 | Permit requirements Langtang | | | |
| 5 | Difficulty compare Everest vs Annapurna | | | |
| 6 | Price from USD Everest Classic | | | |
| 7 | What is included in the trek package | | | |
| 8 | Safety policy altitude sickness | | | |
| 9 | Region Khumbu trekking | | | |
| 10 | FAQ cancellation policy | | | |

## Analysis

- **Vector-only baseline:** (fill) queries where hybrid won: ___
- **Rerank on/off delta:** (fill)
- **False positives:** chunk titles that look relevant but wrong trek

## Check yourself

1. Which query type failed vector-only but passed hybrid?
2. Did `trekSlug` filter help on trek-page-style queries?
3. Is hit@5 ≥ 8/10 for factual trek questions?