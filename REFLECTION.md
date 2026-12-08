# Reflection: Evaluating 4th-Down Go-For-It Rules

## Part 1: Executive Decision Brief

### Business context and models
A coaching staff needs a simple rule for when to go for it on 4th down, one a coordinator can apply in seconds. I compared two one-line rules on every 4th-down pass or run from 2020-2024 (3,927 attempts, nflverse data). **Rule A:** go when there is 1 yard or less to go. **Rule B ("short + midfield"):** go when there are 2 yards or less to go and the ball is at or past midfield. Each rule is a yes/no prediction that the play will convert.

### Metrics and why
I used three metrics. **Precision** is the share of a rule's go calls that converted: when we follow the rule, how often does it work? **Recall** is the share of all conversions the rule called: how many good chances does it leave on the table? **Lift** is precision divided by the 54.5% base rate: does the rule beat going for it at random? I rejected **raw accuracy**. Most go-for-it plays are short, so a rule can look accurate and still miss the conversions that matter.

### Results
**Overall,** Rule A wins on all three metrics: precision 68.9% vs 66.2%, recall 50.9% vs 50.4%, and lift 1.26x vs 1.21x.

**By season,** Rule A was more precise in all five seasons, by 1.3 to 4.7 points (average +2.8).

**By distance,** the biggest finding is what both rules miss. Neither goes beyond 2 yards, so both miss 704 conversions, 33% of all. Teams converted 50.8% of their 3-5 yard tries (863 attempts), close to the base rate.

**By team,** results get noisy. For Eagles runs, Rule B won 2022 on just 15 go calls.

### Recommendation and impact
Use Rule A, but widen it to about 5 yards or less to go. On these attempts, the wider rule makes 3,027 go calls and 61.9% of them convert (lift 1.14). It also catches 87.6% of all conversions instead of 50.9%, which is 785 more of the conversions that actually happened over five seasons. Tries from 3-5 yards also averaged positive EPA (+0.33 per attempt), so they helped the offense score.

### Trade-offs and what to monitor
- **More failed tries.** Precision drops about 7 points (68.9% to 61.9%), and each failure hands the opponent good field position.
- **Selection bias.** The data only covers plays where teams chose to go for it, so it can't say what would have happened on punts and field goals.
- **Approximated conversions.** "Converted" means gaining the yards to go or scoring, so first downs by penalty are missed.

I would monitor three things: the conversion rate on 3-5 yard tries each season, EPA per attempt, and per-team sample sizes before acting on any single-team result.

## Part 2: Technical and Design Reflection

### Before/after semantic model
My first model (`model_before.malloy`) had plays, EPA and success rate, but nothing for 4th downs. The new model (`nfl.malloy`) adds:
- a `fourth_downs` source
- a documented `converted` dimension
- named measures for each rule

Raw columns can't take `#"` docs inside an include, so I described them in `#(agent)` notes instead. I also renamed Rule B's labels to "short + midfield" so no one mistakes it for "4th and 2".

My first AI test was tainted because the same Claude session had written the model, so I redid it in fresh Copilot chats. When asked for the "4th down success rate", Copilot used `success_rate` (positive EPA) with the old model, which is the wrong metric. With the new model it used `fourth_downs` and `conversion_rate`, which is the right one.

### Vega vs React vs Plotly
All three versions draw the same query with the same menus, and their tooltips show the gap vs the other rule and n.

| | Vega-Lite | React (SVG) | Plotly |
|---|---|---|---|
| Code | 21-line page + a shared JSON spec | 22-line page + 85-line chart | 78 lines |
| Extra download | none (engine ships with the runtime) | none | about 4.7 MB |
| Tooltips | browser default, plain text | custom and styled | built in and styled |
| Control over the look | good, through the spec | full | good, but has its own style |
| Best for | quick standard charts | a polished key view | exploring (zoom, pan) |

### A/B feedback and what I changed
Two testers tried the site: an avid NFL fan and an Eagles fan. The NFL fan liked the amount of information and how easy the site was to navigate. The Eagles fan asked me to change the site title from "my-dashboard" and was impressed by how much you can view. Both preferred the React version because it looked cleaner.

I made three changes:
- **Title:** I renamed the home page to "NFL Offenses" and added a build script, so the title can't fall back to the folder name again.
- **Season chart:** I switched the main dashboard's season chart to the React version.
- **Loading text:** some titles briefly said "No 4th-down go-for-it attempts match these filters" while data was still loading. They now say "Loading...".

### My own design improvement
I kept seasons and yards-to-go in natural order instead of sorting by value, because people read those axes in order. Next, I would add a small-sample warning: when a rule has fewer than 30 go calls in a season, the bar fades and gets a "small sample" label. The Eagles view shows why: Rule B "won" 2022 on 15 plays, and a reader could take that as a real result.
