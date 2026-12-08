Decision Brief & Reflection

Part 1: Executive Decision

This dashboard is designed for an NFL offensive coordinator and when to decide to go for it on 4th down.  I took two rules on 3,927 real 4th-down tries from 2020-2024:

- Rule A – go for it with 1 yard or less to go
- Rule B – go for it with 2 yards or less, at or past midfield

Metrics: I used precision (when the rule says go, how often the team converts), recall (how many of all conversions the rule called), and lift (how much better it does than random).  I removed raw accuracy because a rule can look accurate while still missing the conversions that matter.

Results: Rule A wins on all three metrics: precision 68.9% vs 66.2%, recall 50.9% vs 50.4%, and lift 1.26x vs 1.21x. It also wins in all 5 seasons examined, by 2.8 points on average.  Neither rule goes past 2 yards however so both miss 704 conversions, a third of the total.

Recommendation: Use Rule A, widened to 5 yards or less. Teams convert 50.8% of the time on 4th and 3-5 yards, but only 35.7% at 6-10 yards. The wider rule would catch 87.6% of conversions (785 more). The trade off is that precision then drops to 61.9%. I would monitor success on 4th and 3-5 yards after rollout.

Limitation:  The data has no 1st down column, so “converted” means gained the yards needed or scored. 1st downs by penalty do not show up.

Part 2: Reflection

Semantic model: I added named measures, used plain English descriptions and rules, and I hid the raw columns. In a fresh CoPilot chat, my old model answered “4th down success rate” using the wrong column (positive EPA). The new model used conversion rate, which is the correct column.

| | Vega-Lite | React | Plotly |
|---|---|---|---|
| Time to get right | ___ | ___ | ___ |
| Look | Clean | Cleanest | Busier |
| Mouse-over | Pop-up box | Sentence under chart | Pop-up plus zoom |
| Choose it for | Quick charts | Full control | Exploring data |

Feedback: An ‘avid NFL fan’ and an ‘Eagles fan’ both liked the amount of information available and preferred the React chart.  Because of their feedback, the site was renamed from “my-dashboard” to “NFL Offenses” and switched the main season chart to React.

My own improvement was that the page used to say “No 4th-down go-for-it attempts match these filters” while it loaded. It looked janky so it was changed to say “Loading…”.
