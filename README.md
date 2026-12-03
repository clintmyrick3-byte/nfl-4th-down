# NFL Offense Overview

A Malloy dashboard I built on top of my semantic model (`semantic_model.malloynb`) using malloyyo.

## The data

NFL play-by-play data from the nflverse project, 2020-2024 seasons (playoffs included): https://github.com/nflverse/nflverse-data

One row is one play. That covers scrimmage plays (pass, run) and special teams (kickoffs, punts, field goals, extra points), plus QB kneels and spikes.

I kept the data in `docs/` (Option A). The parquet file `docs/nfl_plays.parquet` is only 3.4 MB, so it's well under GitHub's 100 MB file limit. Since the browser loads the whole file once, every filter after that is instant.

## Files

- `nfl.malloy` - my model, pulled out of the notebook. `all_plays` has every play; `plays` is my scrimmage-only (pass + run) source from the notebook; `plays_x` adds the wind and score-state buckets.
- `index.malloy` - exports the sources.
- `dashboards/overview.malloy` - the dashboard: KPI tiles (plays, yards per play, EPA per play, success rate, pass rate, big-play rate) and four charts.
- `scripts/fix-bundle-paths.ps1` - a fix for a bundler bug (see below).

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
malloyyo dashboard bundle --out docs --title "NFL Offense Overview"
powershell -ExecutionPolicy Bypass -File scripts\fix-bundle-paths.ps1
```

The bundle command also serves the site at http://localhost:4180. Run the fix script every time you bundle. To preview while editing, use `malloyyo dashboard dev` (http://localhost:4173), which doesn't need the fix.

## Number check

With the default menus (pass + run, 2020-2024, all teams) the dashboard shows:

- 176,093 plays
- EPA per play 0.008
- Pass rate 58.1%

With the team set to KC, it matches my notebook: Kansas City passed on over 60% of plays every season (63.8% in 2020 down to 60.1% in 2024).
