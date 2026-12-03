# Reflection notes

## Problem solved
Raw columns can't take `#"` docs inside `include`, so they're described in `#(agent)` notes instead.

## Limitation
"Converted" is approximated (yards gained >= yards to go, or TD) because `first_down` isn't in the file; first downs by penalty are missed.

## Rejected metric
Raw accuracy. Most go-for-it plays are short, so a rule can look accurate and still miss the conversions that matter. Precision, recall and lift are better.

## Naming
Renamed Rule B's labels to "short + midfield" so it isn't mistaken for "4th and 2".

## Before/after AI test
The first test in Claude Code was tainted because that session wrote the model. I redid it in fresh Copilot chats. With `model_before.malloy`, "4th down success rate" used `success_rate` (positive EPA). With `nfl.malloy`, it used `fourth_downs` and `conversion_rate`. Screenshots saved.

## Design
Kept seasons and yards-to-go in natural order instead of sorting by value.

## Results
- Rule A beats Rule B on precision (68.9% vs 66.2%), recall (50.9% vs 50.4%) and lift (1.26x vs 1.21x).
- Rule A wins all 5 seasons (avg +2.8 pts).
- Both rules miss 704 conversions (33%) from 3+ yards out.
- Base rate: 54.5% of 3,927 attempts.

## Recommendation idea
Use Rule A, but widen it to about 5 yards or less to go. Teams convert 50.8% of the time on 4th and 3-5 (863 attempts), close to the 54.5% base rate, with positive EPA. Beyond that it drops off: 35.7% at 6-10 yards and 18.1% at 11+.

## Visualization pick
React (reason: cleanest visually)
