import React from "react";
import { useQuery, VegaChart } from "@malloyyo/dashboard";
import { RuleControls, Legend, card, page, h1, sub, seasonLong, seasonTitle, seasonSpec, SEASON_SUB } from "./lib/rules_common.jsx";

// Key view: Vega-Lite. The chart spec (seasonSpec) lives in lib/rules_common.jsx.
export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "rules_precision_by_season", givens });
  return (
    <div style={page}>
      <div style={{ fontSize: 12, color: "var(--dash-muted, #6b7280)", marginBottom: 4 }}>Key view · Vega-Lite</div>
      <h1 style={h1}>{loading && !rows?.length ? "Loading..." : seasonTitle(rows)}</h1>
      <p style={sub}>{SEASON_SUB}</p>
      <RuleControls />
      {error && <pre style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{String(error)}</pre>}
      <div style={{ ...card, marginTop: 12, opacity: loading ? 0.5 : 1 }}>
        <Legend />
        <VegaChart spec={seasonSpec} data={seasonLong(rows)} />
      </div>
    </div>
  );
}
