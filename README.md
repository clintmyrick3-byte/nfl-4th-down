# NFL Offenses

Malloy dashboards I built on top of my semantic model (`semantic_model.malloynb`) using malloyyo: an NFL offense overview, plus an evaluation of two simple 4th-down go-for-it rules.

**Live site:** https://clintmyrick3-byte.github.io/nfl-4th-down/

| Dashboard | What it shows |
|---|---|
| [NFL Offense Overview](https://clintmyrick3-byte.github.io/nfl-4th-down/overview.html) | Run/pass lean, EPA per play and trends by team and season |
| [4th Down Model Evaluation](https://clintmyrick3-byte.github.io/nfl-4th-down/fourth_down_eval.html) | Rule A vs Rule B: precision, recall and lift with n, then where each rule wins or struggles by yards to go and by season |
| [Key view: React](https://clintmyrick3-byte.github.io/nfl-4th-down/rules_react.html) | Rule A vs B precision by season (the version testers preferred) |
| [Key view: Vega-Lite](https://clintmyrick3-byte.github.io/nfl-4th-down/rules_vega.html) / [Plotly](https://clintmyrick3-byte.github.io/nfl-4th-down/rules_plotly.html) | The same view built two other ways, for comparison |

My write-up is in [REFLECTION.md](REFLECTION.md).

## The data

NFL play-by-play data from the nflverse project, 2020-2024 seasons (playoffs included): https://github.com/nflverse/nflverse-data

One row is one play. That covers scrimmage plays (pass, run) and special teams (kickoffs, punts, field goals, extra points), plus QB kneels and spikes.

I kept the data in `docs/` (Option A). The parquet file `docs/nfl_plays.parquet` is only 3.4 MB, so it's well under GitHub's 100 MB file limit. Since the browser loads the whole file once, every filter after that is instant.

## Files

- `nfl.malloy` - my model, pulled out of the notebook. `all_plays` has every play; `plays` is my scrimmage-only (pass + run) source from the notebook; `plays_x` adds the wind and score-state buckets.
- `nfl.malloy` also has `fourth_downs`: 4th-down pass/run plays (go-for-it attempts) with a `converted` dimension and precision/recall/lift measures for both rules.
- `index.malloy` - exports the sources.
- `model_before.malloy` - my model before the 4th-down work, kept for the before/after AI test.
- `dashboards/overview.malloy` - the offense dashboard: KPI tiles (plays, yards per play, EPA per play, success rate, pass rate, big-play rate) and four charts.
- `dashboards/fourth_down_queries.malloy` - the shared 4th-down queries every 4th-down dashboard uses.
- `dashboards/fourth_down_eval.*` - the 4th Down Model Evaluation dashboard.
- `dashboards/rules_vega.*`, `rules_react.*`, `rules_plotly.*` - the key view built three ways. `dashboards/lib/` holds the shared menus, colors, titles and the React chart.
- `scripts/fix-bundle-paths.ps1` - a fix for a bundler bug (see below).
- `ai_test_notes.md`, `reflection_notes.md`, `REFLECTION.md` - AI test notes, working notes and the final reflection.

## The 4th-down rules

- **Rule A:** go when 1 yard or less to go.
- **Rule B (short + midfield):** go when 2 yards or less to go AND at or past midfield. It includes 4th-and-1, so it is not a "4th and 2" rule.

"Converted" = gained the yards to go or scored a touchdown. The file has no `first_down` column, so first downs by penalty are missed. With default menus: base rate 54.5% of 3,927 attempts; Rule A precision 68.9% / recall 50.9% / lift 1.26x; Rule B 66.2% / 50.4% / 1.21x.

## The menus

Every tile and chart responds to all three menus.

- **Team (offense) dropdown** - pick one offense to see its profile. Answers "how does this team compare to the league?" The team list narrows when play types are picked, so it only shows teams that actually ran those plays (and in the selected seasons).
- **Play type multi-select** - defaults to pass and run so the dashboard matches my scrimmage-only model. Adding punts, kickoffs, etc. lets me look at special teams. Answers "does this hold for all plays or just scrimmage plays?"
- **Season range slider (2020 to 2024)** - narrows the years. Answers "has this changed over time?"

The charts answer three questions: Which teams lean on the run vs the pass (pass rate by team)? How efficient is each team per play (EPA per play by team)? How has that changed by season (pass rate and EPA per play by season)?

## Two things the AI got wrong

1. **The title fix broke the build.** I asked for a darker dashboard title. The AI added `dashboards/overview.jsx`, which imported a `Panel` export from `@malloyyo/dashboard` that doesn't exist for custom dashboards. `malloyyo lint` still passed, so the AI reported it as working, but the build failed. I had it delete the file and go back to the plain `overview.malloy` dashboard.
2. **The bundled site had an empty data path.** After `malloyyo dashboard bundle`, the page showed `IO Error: No files found that match the pattern "docs/nfl_plays.parquet"`. The model's path was correct; the problem is a Windows backslash bug in malloyyo 0.2.87's bundler. It wrote `dashboards\overview.malloy`, so it never found the model's data reference and left the data path map empty (`window.__TABLE_FILES__ = {};`). `scripts/fix-bundle-paths.ps1` writes the missing entry (`docs/nfl_plays.parquet` -> `./nfl_plays.parquet`) after bundling.

## How to rebuild

```powershell
npm install        # once: installs plotly.js-dist-min for the Plotly view
npm run lint       # malloyyo lint
npm run build      # bundle into docs/ with the "NFL Offenses" title, then run the fix script
```

`npm run build` runs `malloyyo dashboard bundle --out docs --title "NFL Offenses" --no-serve` and then `scripts\fix-bundle-paths.ps1`. Always bundle through it: without `--title` the site's home page falls back to the folder name ("my-dashboard"), and without the fix script the published pages can't find the data. Commit `docs/` and push; GitHub Pages serves it from `main` / `docs`. To preview while editing, use `npm run dev` (http://localhost:4173), which doesn't need the fix.

## Number check

With the default menus (pass + run, 2020-2024, all teams) the dashboard shows:

- 176,093 plays
- EPA per play 0.008
- Pass rate 58.1%

With the team set to KC, it matches my notebook: Kansas City passed on over 60% of plays every season (63.8% in 2020 down to 60.1% in 2024).
