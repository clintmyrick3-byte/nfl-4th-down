import React from "react";
import { useQuery, VegaChart } from "@malloyyo/dashboard";
import { SeasonChart } from "./lib/season_chart.jsx";
import {
  ACCENT, GRAY, LIGHT, INK, MUTED, RULES,
  RuleControls, Legend, card, page, h1, h2, sub,
  pct, pts, num, times, ok,
  seasonLong, seasonTitle, seasonSpec, SEASON_SUB,
} from "./lib/rules_common.jsx";

// ── KPI strip ──────────────────────────────────────────────────────────
function winner(a, b) {
  if (!ok(a) && !ok(b)) return null;
  if (!ok(b) || a > b) return "Rule A";
  if (!ok(a) || b > a) return "Rule B";
  return "tie";
}

function stripTitle(s) {
  if (!s || !s.attempt_count) return "No 4th-down go-for-it attempts match these filters";
  const p = winner(s.rule_a_precision, s.rule_b_precision);
  const r = winner(s.rule_a_recall, s.rule_b_recall);
  if (p && p !== "tie" && p === r) return `${p} wins on precision, recall and lift`;
  if (p && r && p !== "tie" && r !== "tie") return `${p} is more precise, but ${r} catches more conversions`;
  return "Rule A and Rule B are level on these filters";
}

function RuleRow({ rule, value, n, nLabel }) {
  const c = RULES[rule].color;
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 6 }}>
      <span style={{ width: 10, height: 10, borderRadius: 2, background: c, display: "inline-block" }} />
      <span style={{ fontSize: 13, color: MUTED, width: 52 }}>{rule}</span>
      <span style={{ fontSize: 24, fontWeight: 650, color: rule === "Rule A" ? ACCENT : INK, fontVariantNumeric: "tabular-nums" }}>
        {value}
      </span>
      <span style={{ fontSize: 12, color: MUTED }}>n = {num(n)} {nLabel}</span>
    </div>
  );
}

function Kpi({ label, headline, a, b, foot }) {
  return (
    <div style={{ ...card, flex: "1 1 250px", minWidth: 240 }}>
      <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: ".04em", color: MUTED }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 600, margin: "2px 0 4px" }}>{headline}</div>
      <RuleRow rule="Rule A" {...a} />
      <RuleRow rule="Rule B" {...b} />
      <div style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{foot}</div>
    </div>
  );
}

function compareLine(w, gapText, what) {
  if (!w) return "No go calls";
  if (w === "tie") return `Dead even on ${what}`;
  return `${w} leads by ${gapText}`;
}

function KpiStrip({ s }) {
  if (!s) return null;
  const pW = winner(s.rule_a_precision, s.rule_b_precision);
  const rW = winner(s.rule_a_recall, s.rule_b_recall);
  const lW = winner(s.rule_a_lift, s.rule_b_lift);
  const diff = (a, b) => (ok(a) && ok(b) ? Math.abs(a - b) : null);
  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <Kpi
        label="Precision · go calls that converted"
        headline={compareLine(pW, pts(diff(s.rule_a_precision, s.rule_b_precision)).replace(/^[+−]/, ""), "precision")}
        a={{ value: pct(s.rule_a_precision), n: s.rule_a_go_count, nLabel: "go calls" }}
        b={{ value: pct(s.rule_b_precision), n: s.rule_b_go_count, nLabel: "go calls" }}
        foot={`Base rate: ${pct(s.conversion_rate)} of all ${num(s.attempt_count)} attempts converted`}
      />
      <Kpi
        label="Recall · conversions the rule called"
        headline={compareLine(rW, pts(diff(s.rule_a_recall, s.rule_b_recall)).replace(/^[+−]/, ""), "recall")}
        a={{ value: pct(s.rule_a_recall), n: s.rule_a_hits, nLabel: `of ${num(s.conversion_count)}` }}
        b={{ value: pct(s.rule_b_recall), n: s.rule_b_hits, nLabel: `of ${num(s.conversion_count)}` }}
        foot={`Both rules miss every conversion from 3+ yards out`}
      />
      <Kpi
        label="Lift · precision ÷ base rate"
        headline={compareLine(lW, times(diff(s.rule_a_lift, s.rule_b_lift)), "lift")}
        a={{ value: times(s.rule_a_lift), n: s.rule_a_go_count, nLabel: "go calls" }}
        b={{ value: times(s.rule_b_lift), n: s.rule_b_go_count, nLabel: "go calls" }}
        foot="Above 1.00× = better than going for it at random"
      />
    </div>
  );
}

// ── Chart 1: by yards to go ────────────────────────────────────────────
// Grouped horizontal bars per distance bucket: all conversions (light gray)
// vs the conversions each rule called (accent / gray). Bars start at zero;
// buckets keep their natural short→long order.
function distanceLong(rows) {
  const out = [];
  for (const r of rows || []) {
    const order = Number(String(r.distance_bucket).slice(0, 1));
    const base = { to_go: r.to_go, order, attempts: r.attempt_count, conv_rate: pct(r.conversion_rate), total_conv: r.conversion_count };
    out.push({ ...base, series: "All conversions", value: r.conversion_count, detail: `${num(r.conversion_count)} of ${num(r.attempt_count)} attempts (${pct(r.conversion_rate)})`, n: r.attempt_count });
    for (const [rule, go, hits] of [["Rule A", r.rule_a_go_count, r.rule_a_hits], ["Rule B", r.rule_b_go_count, r.rule_b_hits]]) {
      out.push({
        ...base,
        series: rule,
        value: hits,
        n: go,
        detail: go > 0
          ? `${num(hits)} of ${num(go)} go calls converted (${pct(hits / go)}); caught ${pct(r.conversion_count ? hits / r.conversion_count : null)} of this bucket's conversions`
          : `No go calls at this distance: misses all ${num(r.conversion_count)} conversions`,
      });
    }
  }
  return out;
}

function distanceTitle(rows) {
  const total = (rows || []).reduce((s, r) => s + (r.conversion_count || 0), 0);
  const missed = (rows || []).filter((r) => Number(String(r.distance_bucket)[0]) >= 3).reduce((s, r) => s + (r.conversion_count || 0), 0);
  if (!total) return "No conversions with these filters";
  return `Neither rule goes beyond 2 yards, so both miss ${num(missed)} conversions (${pct(missed / total, 0)} of all)`;
}

const distanceSpec = {
  height: 300,
  config: seasonSpec.config,
  mark: { type: "bar", cornerRadiusEnd: 2 },
  encoding: {
    y: { field: "to_go", type: "ordinal", sort: { field: "order", order: "ascending" }, title: "Yards to go", axis: { grid: false } },
    yOffset: { field: "series", type: "nominal", sort: ["All conversions", "Rule A", "Rule B"] },
    x: { field: "value", type: "quantitative", scale: { zero: true }, title: "Conversions", axis: { format: ",d", tickCount: 5 } },
    color: {
      field: "series",
      type: "nominal",
      scale: { domain: ["All conversions", "Rule A", "Rule B"], range: [LIGHT, ACCENT, GRAY] },
      legend: { orient: "top", title: null, labelColor: "#374151" },
    },
    tooltip: [
      { field: "to_go", title: "To go" },
      { field: "series", title: "Series" },
      { field: "detail", title: "Detail" },
      { field: "n", title: "n", format: "," },
    ],
  },
};

// ── page ───────────────────────────────────────────────────────────────
// While a query has not returned yet, say so instead of computing an
// action title from empty rows ("No 4th-down attempts match…").
function titleOrLoading(q, make) {
  return q.loading && !q.rows?.length ? "Loading..." : make();
}

export default function Dashboard({ dashboard, givens }) {
  const score = useQuery({ query: "rule_scorecard_q", givens });
  const dist = useQuery({ query: "rules_by_distance_q", givens });
  const season = useQuery({ query: "rules_precision_by_season", givens });
  const s = score.rows?.[0];
  const err = score.error || dist.error || season.error;

  return (
    <div style={page}>
      <h1 style={h1}>{dashboard?.title ?? "4th Down Model Evaluation"}</h1>
      <p style={sub}>
        Two one-line go-for-it rules, scored on 4th-down pass/run attempts (2020-2024). "Converted" = gained the
        yards to go or scored. Rules are scored only on plays where teams chose to go, so this describes those
        attempts, not what would happen on punts and field goals.
      </p>
      <RuleControls />
      {err && <pre style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{String(err)}</pre>}

      <h2 style={{ ...h2, marginTop: 16 }}>{titleOrLoading(score, () => stripTitle(s))}</h2>
      <Legend />
      <div style={{ opacity: score.loading ? 0.5 : 1 }}>
        <KpiStrip s={s} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 12, marginTop: 16 }}>
        <div style={card}>
          <h2 style={h2}>{titleOrLoading(dist, () => distanceTitle(dist.rows))}</h2>
          <p style={sub}>Conversions by yards to go, and how many of them each rule said to go for. Hover for precision and n.</p>
          <VegaChart spec={distanceSpec} data={distanceLong(dist.rows)} />
        </div>
        <div style={card}>
          <h2 style={h2}>{titleOrLoading(season, () => seasonTitle(season.rows))}</h2>
          <p style={sub}>{SEASON_SUB}</p>
          <div style={{ opacity: season.loading ? 0.5 : 1 }}>
            <SeasonChart data={seasonLong(season.rows)} />
          </div>
        </div>
      </div>
    </div>
  );
}
