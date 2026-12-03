// Shared pieces for the Step 5 dashboards (fourth_down_eval, rules_vega,
// rules_react, rules_plotly): the menus, the palette, number formatting,
// the long-format reshape for the season view, and the action-title logic.
// Every query lives in dashboards/fourth_down_queries.malloy.
import React from "react";
import { Controls, Given, MultiSelect } from "@malloyyo/dashboard";

// Neutral gray + ONE accent. Rule A gets the accent, Rule B a dark gray,
// context (all attempts / base rate) a light gray.
export const ACCENT = "#2563eb";
export const GRAY = "#6b7280";
export const LIGHT = "#d1d5db";
export const INK = "#111827";
export const MUTED = "#6b7280";

export const RULES = {
  "Rule A": { short: "Rule A", def: "go when 1 yard or less to go", color: ACCENT },
  "Rule B": { short: "Rule B", def: "go when 2 yards or less AND at/past midfield", color: GRAY },
};

export const ok = (x) => x != null && Number.isFinite(Number(x));
export const pct = (x, d = 1) => (ok(x) ? `${(Number(x) * 100).toFixed(d)}%` : "–");
export const pts = (x) => (ok(x) ? `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)} pts` : "–");
export const num = (n) => (ok(n) ? Number(n).toLocaleString("en-US") : "–");
export const times = (x) => (ok(x) ? `${Number(x).toFixed(2)}×` : "–");

// The SAME three menus on every Step 5 dashboard. Play type is limited to
// pass/run: fourth_downs only holds go-for-it attempts, so punt/FG options
// would always return nothing.
export function RuleControls() {
  return (
    <Controls>
      <Given name="SEASON" />
      <Given name="TEAM" />
      <MultiSelect given="PLAY_TYPE" label="Play type" options={["pass", "run"]} />
    </Controls>
  );
}

// Card surface that stays light in dark mode too (chart text is dark).
export const card = {
  background: "var(--dash-panel-bg, #fff)",
  color: INK,
  border: "1px solid var(--dash-border, #e5e7eb)",
  borderRadius: "var(--dash-radius, 8px)",
  padding: 16,
};

export const page = { maxWidth: 1100, margin: "0 auto", padding: 24 };
export const h1 = { fontSize: 22, lineHeight: 1.3, margin: "0 0 4px" };
export const h2 = { fontSize: 16, lineHeight: 1.35, margin: "0 0 4px", fontWeight: 600 };
export const sub = { fontSize: 13, color: "var(--dash-muted, #6b7280)", margin: "0 0 12px" };

// rules_precision_by_season rows (wide: one row per season) → long rows
// (one per season × rule) with the gap vs the OTHER rule and n.
export function seasonLong(rows) {
  const out = [];
  for (const r of rows || []) {
    const a = { rule: "Rule A", precision: r.rule_a_precision, n: r.rule_a_go_count, hits: r.rule_a_hits };
    const b = { rule: "Rule B", precision: r.rule_b_precision, n: r.rule_b_go_count, hits: r.rule_b_hits };
    for (const [me, other] of [[a, b], [b, a]]) {
      const gap = ok(me.precision) && ok(other.precision) ? me.precision - other.precision : null;
      out.push({
        season: String(r.season_label),
        rule: me.rule,
        precision: ok(me.precision) ? Number(me.precision) : null,
        precision_label: pct(me.precision),
        gap,
        gap_label: gap == null ? "– (other rule made no go calls)" : `${pts(gap)} vs ${other.rule}`,
        n: Number(me.n ?? 0),
        hits: Number(me.hits ?? 0),
        base_rate: r.conversion_rate,
      });
    }
  }
  return out;
}

// Action title for the season view: say who wins, how often, by how much.
export function seasonTitle(rows) {
  const valid = (rows || []).filter((r) => r.rule_a_go_count > 0 && r.rule_b_go_count > 0);
  if (!valid.length) return "Not enough go calls for both rules with these filters";
  const aWins = valid.filter((r) => r.a_minus_b > 0).length;
  const bWins = valid.filter((r) => r.a_minus_b < 0).length;
  const k = valid.length;
  const avg = valid.reduce((s, r) => s + r.a_minus_b, 0) / k;
  const seasons = k === 1 ? "the season" : `${k} seasons`;
  if (aWins === k) return `Rule A's go calls converted more often than Rule B's in every one of ${seasons} (avg ${pts(avg)})`;
  if (bWins === k) return `Rule B's go calls converted more often than Rule A's in every one of ${seasons} (avg ${pts(-avg)})`;
  return `Rule A was more precise in ${aWins} of ${k} seasons, Rule B in ${bWins} (avg gap ${pts(avg)} for A)`;
}

export const SEASON_SUB =
  "Precision = share of a rule's go calls that converted. 4th-down pass/run attempts only; hover a bar for the gap vs the other rule and n.";

export function Legend() {
  return (
    <div style={{ display: "flex", gap: 16, fontSize: 13, margin: "4px 0 8px", flexWrap: "wrap" }}>
      {Object.entries(RULES).map(([k, r]) => (
        <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 12, borderRadius: 2, background: r.color, display: "inline-block" }} />
          <b>{k}</b> <span style={{ color: MUTED }}>{r.def}</span>
        </span>
      ))}
    </div>
  );
}

// One Vega-Lite spec for the key view, shared by rules_vega and the main
// dashboard: grouped bars, y from zero, accent = Rule A.
export const seasonSpec = {
  height: 300,
  config: {
    view: { stroke: null },
    font: "system-ui, -apple-system, Segoe UI, sans-serif",
    axis: { labelColor: "#374151", titleColor: MUTED, domainColor: LIGHT, tickColor: LIGHT, gridColor: "#eef0f3" },
  },
  mark: { type: "bar", cornerRadiusEnd: 2 },
  encoding: {
    x: { field: "season", type: "ordinal", sort: "ascending", title: null, axis: { labelAngle: 0, grid: false } },
    xOffset: { field: "rule", type: "nominal", sort: ["Rule A", "Rule B"] },
    y: {
      field: "precision",
      type: "quantitative",
      scale: { domain: [0, 1], zero: true },
      axis: { format: ".0%", tickCount: 5 },
      title: "Go calls that converted",
    },
    color: {
      field: "rule",
      type: "nominal",
      scale: { domain: ["Rule A", "Rule B"], range: [ACCENT, GRAY] },
      legend: null,
    },
    tooltip: [
      { field: "rule", title: "Rule" },
      { field: "season", title: "Season" },
      { field: "precision_label", title: "Precision" },
      { field: "gap_label", title: "Gap" },
      { field: "n", title: "n (go calls)", format: "," },
      { field: "hits", title: "Converted", format: "," },
    ],
  },
};
