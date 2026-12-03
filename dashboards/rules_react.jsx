import React, { useState } from "react";
import { useQuery } from "@malloyyo/dashboard";
import {
  RuleControls, Legend, RULES, LIGHT, MUTED, INK,
  card, page, h1, sub, num, seasonLong, seasonTitle, SEASON_SUB,
} from "./lib/rules_common.jsx";

// Key view: plain React + SVG. Same grouped bars as the Vega-Lite version:
// y from 0% to 100%, seasons in order, Rule A in the accent color.
const W = 720, H = 320, M = { top: 12, right: 12, bottom: 32, left: 52 };
const IW = W - M.left - M.right, IH = H - M.top - M.bottom;
const TICKS = [0, 0.25, 0.5, 0.75, 1];

function Chart({ data }) {
  const [hover, setHover] = useState(null);
  const seasons = [...new Set(data.map((d) => d.season))].sort();
  const band = seasons.length ? IW / seasons.length : IW;
  const barW = Math.min(36, (band * 0.7) / 2);
  const y = (v) => IH - v * IH;

  return (
    <div style={{ position: "relative" }} onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Rule A vs Rule B precision by season" style={{ display: "block", fontFamily: "system-ui, sans-serif" }}>
        <g transform={`translate(${M.left},${M.top})`}>
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={0} x2={IW} y1={y(t)} y2={y(t)} stroke={t === 0 ? LIGHT : "#eef0f3"} />
              <text x={-8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="#374151">{Math.round(t * 100)}%</text>
            </g>
          ))}
          <text transform={`translate(${-40},${IH / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill={MUTED}>Go calls that converted</text>
          {seasons.map((s, i) => {
            const cx = i * band + band / 2;
            return (
              <g key={s}>
                {["Rule A", "Rule B"].map((rule, j) => {
                  const d = data.find((r) => r.season === s && r.rule === rule);
                  if (!d || d.precision == null) return null;
                  const x = cx - barW - 1 + j * (barW + 2);
                  const active = hover && hover.d === d;
                  return (
                    <rect
                      key={rule}
                      x={x} y={y(d.precision)} width={barW} height={IH - y(d.precision)}
                      rx={2}
                      fill={RULES[rule].color}
                      opacity={hover && !active ? 0.55 : 1}
                      onMouseEnter={() => setHover({ d, x: M.left + x + barW / 2, y: M.top + y(d.precision) })}
                    />
                  );
                })}
                <text x={cx} y={IH + 20} textAnchor="middle" fontSize={12} fill="#374151">{s}</text>
              </g>
            );
          })}
        </g>
      </svg>
      {hover && (
        <div
          style={{
            position: "absolute",
            left: `${(hover.x / W) * 100}%`,
            top: `${(hover.y / H) * 100}%`,
            transform: "translate(-50%, calc(-100% - 8px))",
            background: "#fff",
            color: INK,
            border: "1px solid #e5e7eb",
            borderRadius: 6,
            boxShadow: "0 4px 12px rgba(0,0,0,.12)",
            padding: "8px 10px",
            fontSize: 12,
            lineHeight: 1.5,
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          <div><b style={{ color: RULES[hover.d.rule].color }}>{hover.d.rule}</b> · {hover.d.season}</div>
          <div>Precision <b>{hover.d.precision_label}</b></div>
          <div>Gap: {hover.d.gap_label}</div>
          <div>n = {num(hover.d.n)} go calls ({num(hover.d.hits)} converted)</div>
        </div>
      )}
    </div>
  );
}

export default function Dashboard({ givens }) {
  const { rows, loading, error } = useQuery({ query: "rules_precision_by_season", givens });
  return (
    <div style={page}>
      <div style={{ fontSize: 12, color: "var(--dash-muted, #6b7280)", marginBottom: 4 }}>Key view · React + SVG</div>
      <h1 style={h1}>{loading && !rows?.length ? "Loading…" : seasonTitle(rows)}</h1>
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
