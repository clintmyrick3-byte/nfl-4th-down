import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { useQuery } from "@malloyyo/dashboard";
import {
  RuleControls, Legend, RULES, LIGHT, MUTED,
  card, page, h1, sub, seasonLong, seasonTitle, SEASON_SUB,
} from "./lib/rules_common.jsx";

// Key view: Plotly. Same grouped bars as the Vega-Lite and React versions.
function Chart({ data }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const traces = ["Rule A", "Rule B"].map((rule) => {
      const pts = data.filter((d) => d.rule === rule).sort((a, b) => a.season.localeCompare(b.season));
      return {
        type: "bar",
        name: rule,
        x: pts.map((d) => d.season),
        y: pts.map((d) => d.precision),
        marker: { color: RULES[rule].color },
        customdata: pts.map((d) => [d.gap_label, d.n.toLocaleString("en-US"), d.hits.toLocaleString("en-US")]),
        hovertemplate:
          `<b>${rule}</b> · %{x}<br>` +
          "Precision <b>%{y:.1%}</b><br>" +
          "Gap: %{customdata[0]}<br>" +
          "n = %{customdata[1]} go calls (%{customdata[2]} converted)<extra></extra>",
      };
    });
    const layout = {
      barmode: "group",
      bargap: 0.3,
      bargroupgap: 0.06,
      height: 320,
      margin: { t: 8, r: 8, b: 32, l: 56 },
      showlegend: false,
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      font: { family: "system-ui, -apple-system, Segoe UI, sans-serif", size: 12, color: "#374151" },
      xaxis: { type: "category", categoryorder: "category ascending", showgrid: false, linecolor: LIGHT },
      yaxis: {
        range: [0, 1],
        rangemode: "tozero",
        tickformat: ".0%",
        dtick: 0.25,
        gridcolor: "#eef0f3",
        zeroline: true,
        zerolinecolor: LIGHT,
        title: { text: "Go calls that converted", font: { color: MUTED, size: 11 } },
      },
      hoverlabel: { bgcolor: "#fff", bordercolor: "#e5e7eb", font: { color: "#111827" } },
    };
    Plotly.react(el, traces, layout, { displayModeBar: false, responsive: true });
  }, [data]);

  useEffect(() => () => { if (ref.current) Plotly.purge(ref.current); }, []);

  return <div ref={ref} style={{ width: "100%" }} />;
}

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "rules_precision_by_season", givens });
  return (
    <div style={page}>
      <div style={{ fontSize: 12, color: "var(--dash-muted, #6b7280)", marginBottom: 4 }}>Key view · Plotly</div>
      <h1 style={h1}>{loading && !rows?.length ? "Loading..." : seasonTitle(rows)}</h1>
      <p style={sub}>{SEASON_SUB}</p>
      <RuleControls />
      {error && <pre style={{ color: "crimson", whiteSpace: "pre-wrap" }}>{String(error)}</pre>}
      <div style={{ ...card, marginTop: 12, opacity: loading ? 0.5 : 1 }}>
        <Legend />
        <Chart data={seasonLong(rows)} />
      </div>
    </div>
  );
}
