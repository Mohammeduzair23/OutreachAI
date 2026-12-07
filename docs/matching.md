# Matching methodology (algorithm `v1-weighted`)

Deterministic and explainable: no LLM decides the ranking. Same profile + same dataset = same result.
Weights are an **initial heuristic to tune**, not an objective measure of anyone's suitability.

| Component | Weight | Score 0-100 |
|---|---|---|
| Skills | 35 | User skills found in the startup's `tags` or description (whole word). 1 match = 33, 2 = 67, 3+ = 100 |
| Industry interest | 25 | User interests sharing a significant word with industry/tags. 1 = 50, 2+ = 100 |
| Education | 15 | Degree field shares a word with the startup's topics = 100; any technical degree = 50; else 0 |
| Experience | 15 | Words in past roles/descriptions that appear in the startup's topics. 1 = 33, 2 = 67, 3+ = 100 |
| Location | 10 | A preferred location equals the startup's location (Bangalore = Bengaluru). "India" matches all (dataset is India-only) |

`total = round(sum(weight * component) / 100)`. Ties break by startup name, then founder name.
Weights can be overridden with `matching.weights.skills=...` etc. (must sum to 100).

## Honest limitations
- **Only as good as the tags.** Tags are our own domain keywords, not sourced claims. Until tags include real tech-stack terms
  (from job posts / engineering blogs), the skills component is mostly dormant for most startups.
- A section the user leaves empty scores 0, so totals only reflect what the user told us.
- Exact-word matching: "Postgres" and "PostgreSQL" are different unless one appears in the description. No synonyms or embeddings yet.
- The "technical degree = 50" rule is a baseline that favours technical profiles for every startup in a tech-only dataset.
- No personal connections are inferred: the dataset has no evidence for them.

## Scaling path
Filters run in SQL; scoring and sorting run in memory over the filtered set, then the page is sliced. Fine for hundreds of founders.
Beyond that: pre-filter by tag overlap in SQL (GIN index on `tags`), precompute scores into a `match_results` table
(`user_id, founder_id, components, total, algorithm_version, calculated_at`), then embeddings for semantic matching.
