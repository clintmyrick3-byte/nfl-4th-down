# Step 2e: AI test notes

The AI (Claude) answered three 4th-down questions twice: first with only `model_before.malloy` (my model before the 4th-down work), then with `nfl.malloy` through `index.malloy` (the published surface). All numbers are 2020-2024 regular season + playoffs.

"Going for it" = a pass or run play on 4th down. "Converted" = gained the yards to go or scored a touchdown. That is an approximation, because the file has no `first_down` column (first downs by penalty are missed).

---

## Round 1: model_before.malloy only

The old model has no 4th-down source, no `converted` dimension and no rule measures. Everything 4th-down specific had to be written by the AI. The only measures of mine it could reuse were `play_count`, `epa_per_play` and `success_rate`. It also relied on knowing that my `plays` source is already filtered to pass and run, so `plays` + `down = 4` means "went for it".

### Q3. How often do teams convert on 4th down?

```malloy
run: plays -> {
  where: down = 4
  aggregate:
    attempts is count()
    conversions is count() { where: yards_gained >= ydstogo or touchdown = 1 }
    conversion_rate is count() { where: yards_gained >= ydstogo or touchdown = 1 } / count()
}
```
**Measures:** all written by the AI (the conversion test had to be invented and typed twice).

```malloy
run: all_plays -> {
  where: down = 4
  group_by: choice is pick 'Go for it (pass/run)' when play_type = 'pass' or play_type = 'run' else play_type
  aggregate:
    play_count
    share_of_4th_downs is play_count / all(play_count)
    epa_per_play
  order_by: play_count desc
}
```
**Measures:** mine (`play_count`, `epa_per_play`) plus an AI-written dimension and share. The AI's first try put the share in `calculate:` and failed to compile; it had to rewrite it with `all()`.

**Answer:** Teams went for it 3,927 times on 4th down and converted 2,140, which is **54.5%**. But going for it is rare: only **19.8%** of 4th downs are go attempts. 55.1% are punts and 25.1% are field goals.

### Q1. When should a team go for it on 4th down?

```malloy
run: plays -> {
  where: down = 4
  extend: {
    dimension:
      to_go is
        pick '1 To go: 1' when ydstogo <= 1
        pick '2 To go: 2' when ydstogo = 2
        pick '3 To go: 3-5' when ydstogo <= 5
        pick '4 To go: 6-10' when ydstogo <= 10
        else '5 To go: 11+'
    measure:
      conv_rate is count() { where: yards_gained >= ydstogo or touchdown = 1 } / count()
  }
  group_by: to_go
  aggregate: play_count, conv_rate, epa_per_play
  nest: by_side is {
    group_by: side is pick 'Own half' when yardline_100 > 50 else 'Opponent half'
    aggregate: play_count, conv_rate, epa_per_play
    order_by: side
  }
  order_by: to_go
}
```
**Measures:** mine (`play_count`, `epa_per_play`) plus an AI-written distance bucket, field-side split and conversion rate.

| To go | Attempts | Converted | EPA per attempt |
|---|---|---|---|
| 1 yard | 1,580 | 68.9% | +0.32 |
| 2 yards | 584 | 59.4% | +0.47 |
| 3-5 yards | 863 | 50.8% | +0.33 |
| 6-10 yards | 585 | 35.7% | -0.27 |
| 11+ yards | 315 | 18.1% | -0.95 |

**Answer:** Go for it with about 5 yards or less to go. Those attempts convert at least half the time and average positive EPA. From 6+ yards, conversion drops to about a third and EPA turns negative. For comparison, punts average -0.10 EPA and field goals +0.02. Field position mattered less than distance: at 1 yard to go, conversion was about 69% on either half of the field.

### Q2. Which rule is more reliable, 4th and 1 or 4th and 2?

```malloy
run: plays -> {
  where: down = 4 and ydstogo <= 2
  group_by: ydstogo
  aggregate:
    play_count
    conversion_rate is count() { where: yards_gained >= ydstogo or touchdown = 1 } / count()
    epa_per_play
    success_rate
  order_by: ydstogo
}
```
**Measures:** mine (`play_count`, `epa_per_play`, `success_rate`) plus the AI-written conversion rate (a third copy of the same test).

**Answer:** **4th and 1 is more reliable.** It converts 68.9% of the time (1,580 tries) against 59.4% on 4th and 2 (584 tries). But 4th and 2 averaged more EPA per attempt (+0.47 vs +0.32): fewer conversions, but they were worth more. "Reliable" here means conversion rate.

---

## Round 2: nfl.malloy (via index.malloy)

### Q3. How often do teams convert on 4th down?

```malloy
run: fourth_downs -> { aggregate: attempt_count, conversion_count, conversion_rate }
```
**Measures:** all mine.

```malloy
run: all_plays -> {
  where: down = 4
  group_by: choice is pick 'Go for it (pass/run)' when is_scrimmage else play_type
  aggregate:
    play_count
    share_of_4th_downs is play_count / all(play_count)
    epa_per_play
  order_by: play_count desc
}
```
**Measures:** mine (`play_count`, `epa_per_play`, `is_scrimmage`) plus an AI-written `choice` grouping and share. The model has no "how often do teams go for it" measure, so this part still had to be written.

**Answer:** Same as Round 1: **54.5%** (2,140 of 3,927 attempts), and teams go for it on **19.8%** of 4th downs.

### Q1. When should a team go for it on 4th down?

```malloy
run: fourth_downs -> rule_scorecard
run: fourth_downs -> by_distance + { aggregate: epa_per_play }
```
**Measures:** all mine. `rule_scorecard` and `by_distance` are my views; the AI only added `epa_per_play` to `by_distance`.

| | Go calls | Precision | Recall | Lift |
|---|---|---|---|---|
| Base rate (all attempts) | 3,927 | 54.5% | | |
| Rule A (1 yard or less) | 1,580 | 68.9% | 50.9% | 1.26 |
| Rule B (2 or less, at/past midfield) | 1,630 | 66.2% | 50.4% | 1.21 |

`by_distance` returned the same table as Round 1 (68.9% / 59.4% / 50.8% / 35.7% / 18.1%; EPA +0.32 / +0.47 / +0.33 / -0.27 / -0.95).

**Answer:** Same conclusion as Round 1: go for it with about 5 yards or less to go. As one-line rules, Rule A is the stronger one. Its go calls convert 68.9% of the time (lift 1.26), versus 66.2% for Rule B (lift 1.21), and it catches slightly more of the conversions (recall 50.9% vs 50.4%). Both rules only catch about half the conversions, because teams also convert plenty of 3-5 yard tries.

### Q2. Which rule is more reliable, 4th and 1 or 4th and 2?

```malloy
run: fourth_downs -> {
  where: ydstogo <= 2
  group_by: ydstogo
  aggregate: attempt_count, conversion_rate, epa_per_play, success_rate
  order_by: ydstogo
}
```
**Measures:** all mine. The AI wrote only the `where` and `group_by`.

**Answer:** Same as Round 1: **4th and 1** (68.9% vs 59.4%), with 4th and 2 worth more EPA per attempt.

**A trap the AI noticed:** my Rule B is *not* "go on 4th and 2". It is "2 yards or less AND at or past midfield", so it includes 4th-and-1 plays. Comparing `rule_a_precision` to `rule_b_precision` (68.9% vs 66.2%) looks like an answer to this question, but it compares overlapping groups. The AI grouped by `ydstogo` instead. A less careful reader of the model could have used the rule measures and got a misleading answer.

---

## What changed between the two rounds

- **The numbers were identical.** Both rounds computed the same things from the same data.
- **The work moved from the query into the model.** In Round 1 the AI had to invent the conversion test, retype it three times, and know that `plays` already means "went for it" once `down = 4` is added. In Round 2 every 4th-down number came from a named, documented measure, and most queries were one line.
- **The definitions are now stated, not guessed.** In Round 1, the meaning of "converted" was the AI's choice; another AI could pick something else (e.g. `success`) and get a different rate. In Round 2 the model's `#(agent)` notes say how `converted` is approximated and that the rules are only scored on plays where teams chose to go for it.
- **Fewer mistakes.** Round 1 had one failed query (`calculate:` vs `aggregate:`). Round 2 had none.
- **What the new model still doesn't answer on its own:**
  - "How often do teams go for it" needs `all_plays` plus hand-written logic; there is no go-for-it-rate measure.
  - "Should" is a judgment. Neither model can say what would have happened on the plays teams punted, so every answer here describes attempts teams *chose* to make (selection bias).
  - The Rule B name invites the 4th-and-2 mix-up above.

**Follow-up (after the test):** I relabeled Rule B in `nfl.malloy` to "Rule B: short + midfield" so it isn't confused with 4th and 2. The measure names (`rule_b_precision`, `rule_b_recall`, `rule_b_lift`) stayed the same for the assignment. Their labels and descriptions now spell out the rule (2 yards or less to go AND at or past midfield, includes 4th-and-1). The dimension `rule_b_go` became `rule_b_short_midfield_go`. It also has an `#(agent)` note telling AI readers to group by `ydstogo` to compare 4th-and-1 with 4th-and-2. The numbers didn't change (1,630 go calls, 66.2% precision, 50.4% recall, lift 1.21). The queries and answers above are from before the relabel.

---

## Re-run (2026-12-03): "How often do NFL teams convert on 4th down?"

Asked again in a fresh session, after the Rule B relabel, to check the answers still hold.

### model_before.malloy only

```malloy
run: plays -> {
  where: down = 4
  aggregate:
    attempts is count()
    conversions is count() { where: yards_gained >= ydstogo or touchdown = 1 }
    conversion_rate is count() { where: yards_gained >= ydstogo or touchdown = 1 } / count()
}
```
**Answer:** 2,140 conversions on 3,927 go-for-it attempts = **54.5%**. The conversion test was written by the AI (model_before has no `converted` field).

### index.malloy only

```malloy
run: fourth_downs -> {
  aggregate: attempt_count, conversion_count, conversion_rate
}
```
**Answer:** 2,140 conversions on 3,927 attempts = **54.5%**, all from the model's own measures.

### Do they differ?

**No.** Same counts and same rate (0.54495). The generated SQL has the same `WHERE down = 4 AND play_type IN (pass, run)` filter and the same conversion test. The only difference is where the definition lives: inline in the query for model_before, a named measure for index.malloy.

---

## Copilot test (fresh chats)

I tested with Copilot in fresh chats. With model_before.malloy, "4th down success rate" used `success_rate` (positive EPA). With nfl.malloy, it used `fourth_downs` and `conversion_rate`.
