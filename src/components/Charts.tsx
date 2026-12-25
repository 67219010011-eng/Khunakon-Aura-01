import React, { useState } from 'react';
import { CLEANLINESS_CATEGORIES } from '../constants/standards';
import { CategoryScoresMap, CleanlinessEvaluation, VendorStall } from '../types';

export function CategoryBarChart({ scores }: { scores: CategoryScoresMap }) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const items = CLEANLINESS_CATEGORIES.map((cat) => ({
    key: cat.key,
    label: cat.shortLabel,
    fullTitle: cat.title,
    value: Math.round((scores[cat.key] ?? 0) * 10) / 10,
  }));

  return (
    <div className="space-y-4">
      <div className="h-60 flex items-end gap-3 sm:gap-5 pt-6 pb-2 px-2 relative border-b border-slate-200 dark:border-slate-800">
        {/* 80% Pass Threshold Line */}
        <div
          className="absolute left-0 right-0 border-t border-dashed border-amber-500/70 pointer-events-none flex justify-end"
          style={{ bottom: 'calc(80% * 0.85 + 8px)' }}
        >
          <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 bg-white dark:bg-slate-900 px-1.5 -translate-y-2.5">
            เกณฑ์ผ่าน 80%
          </span>
        </div>

        {items.map((item) => {
          const barColor =
            item.value >= 85
              ? 'bg-emerald-600 dark:bg-emerald-500'
              : item.value >= 75
              ? 'bg-amber-500 dark:bg-amber-400'
              : 'bg-rose-600 dark:bg-rose-500';

          const heightPct = Math.max(4, Math.min(100, item.value));

          return (
            <div
              key={item.key}
              onMouseEnter={() => setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className="flex-1 flex flex-col items-center h-full justify-end group relative"
            >
              {hoveredKey === item.key && (
                <div className="absolute -top-2 z-10 px-2.5 py-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap shadow-sm">
                  {item.fullTitle}: <span className="font-mono">{item.value}%</span>
                </div>
              )}
              <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 mb-1.5 tabular-nums">
                {item.value}%
              </span>
              <div className="w-full max-w-[54px] h-[82%] bg-slate-100 dark:bg-slate-800/80 rounded-t-md flex items-end overflow-hidden">
                <div
                  className={`w-full rounded-t-md transition-all duration-300 ${barColor}`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-5 gap-2 text-center">
        {items.map((item) => (
          <div key={item.key} className="text-[11px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight">
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function RadarHygieneChart({ scores }: { scores: CategoryScoresMap }) {
  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 88;
  const categories = CLEANLINESS_CATEGORIES;
  const count = categories.length;

  const getPoint = (index: number, pct: number) => {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [20, 40, 60, 80, 100];
  const scorePolygon = categories
    .map((c, idx) => {
      const pt = getPoint(idx, scores[c.key] ?? 0);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  const targetPolygon = categories
    .map((_, idx) => {
      const pt = getPoint(idx, 80);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[270px] h-auto overflow-visible"
        role="img"
        aria-label="กราฟเรดาร์มาตรฐานความสะอาด 5 หมวดหมู่"
      >
        {/* Grid Rings */}
        {rings.map((ring) => {
          const pts = categories
            .map((_, idx) => {
              const p = getPoint(idx, ring);
              return `${p.x},${p.y}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeWidth={1}
            />
          );
        })}

        {/* Axis Lines */}
        {categories.map((cat, idx) => {
          const outer = getPoint(idx, 100);
          const labelPt = getPoint(idx, 124);
          return (
            <g key={cat.key}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-600 dark:fill-slate-300 text-[10px] font-medium"
              >
                {cat.shortLabel}
              </text>
            </g>
          );
        })}

        {/* 80% Target Benchmark */}
        <polygon
          points={targetPolygon}
          fill="none"
          stroke="#d97706"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />

        {/* Actual Score Area */}
        <polygon
          points={scorePolygon}
          fill="rgba(5, 150, 105, 0.22)"
          stroke="#059669"
          strokeWidth={2}
        />

        {categories.map((cat, idx) => {
          const pt = getPoint(idx, scores[cat.key] ?? 0);
          return (
            <circle
              key={cat.key}
              cx={pt.x}
              cy={pt.y}
              r={3.5}
              className="fill-emerald-700 dark:fill-emerald-400 stroke-white dark:stroke-slate-900"
              strokeWidth={1.5}
            />
          );
        })}
      </svg>

      <div className="flex items-center justify-center gap-5 text-xs text-slate-500 dark:text-slate-400 mt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-600 inline-block" />
          คะแนนเฉลี่ยจริง
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-amber-600 inline-block" />
          เกณฑ์มาตรฐาน (80%)
        </span>
      </div>
    </div>
  );
}

export function VendorComparisonChart({ vendors }: { vendors: VendorStall[] }) {
  const sorted = [...vendors].sort((a, b) => b.latestScore - a.latestScore);

  if (sorted.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
        ยังไม่มีข้อมูลร้านค้าในระบบ
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sorted.map((vendor) => {
        const score = Math.round(vendor.latestScore * 10) / 10;
        const barColor =
          score === 0
            ? 'bg-slate-300 dark:bg-slate-700'
            : score >= 80
            ? 'bg-emerald-600 dark:bg-emerald-500'
            : score >= 70
            ? 'bg-amber-500'
            : 'bg-rose-600';

        return (
          <div key={vendor.id} className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0 truncate">
                <span className="font-mono text-slate-500 dark:text-slate-400 mr-2">
                  {vendor.stallNumber}
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-100">
                  {vendor.name}
                </span>
              </div>
              <div className="shrink-0 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                {vendor.latestGrade === 'ยังไม่ประเมิน'
                  ? 'ยังไม่ประเมิน'
                  : `${score}% · ${vendor.latestGrade}`}
              </div>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${Math.max(score > 0 ? 3 : 0, Math.min(100, score))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function EvaluationTrendChart({
  evaluations,
}: {
  evaluations: CleanlinessEvaluation[];
}) {
  const recent = [...evaluations]
    .sort((a, b) => a.evaluationDate.localeCompare(b.evaluationDate))
    .slice(-10);

  if (recent.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        ยังไม่มีประวัติการประเมินสำหรับแสดงแนวโน้ม
      </div>
    );
  }

  const width = 520;
  const height = 180;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = recent.map((ev, idx) => {
    const x =
      recent.length === 1
        ? padX + plotW / 2
        : padX + (idx / (recent.length - 1)) * plotW;
    const y = padY + (1 - Math.min(100, Math.max(0, ev.percentage)) / 100) * plotH;
    return { x, y, ev };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const passY = padY + (1 - 80 / 100) * plotH;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 min-w-[360px]"
        role="img"
        aria-label="กราฟแนวโน้มคะแนนความสะอาดล่าสุด"
      >
        {[0, 50, 80, 100].map((val) => {
          const y = padY + (1 - val / 100) * plotH;
          return (
            <g key={val}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                className={
                  val === 80
                    ? 'stroke-amber-500/70'
                    : 'stroke-slate-200 dark:stroke-slate-800'
                }
                strokeDasharray={val === 80 ? '4 3' : undefined}
                strokeWidth={1}
              />
              <text
                x={4}
                y={y + 3}
                className="fill-slate-400 text-[10px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#059669"
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}

        {points.map((p) => (
          <g key={p.ev.id}>
            <circle
              cx={p.x}
              cy={p.y}
              r={4}
              className="fill-emerald-600 dark:fill-emerald-400 stroke-white dark:stroke-slate-900"
              strokeWidth={1.5}
            >
              <title>{`${p.ev.stallNumber} ${p.ev.vendorName} (${p.ev.evaluationDate}): ${p.ev.percentage}%`}</title>
            </circle>
            <text
              x={p.x}
              y={height - 3}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
            >
              {p.ev.evaluationDate.slice(5)}
            </text>
          </g>
        ))}

        <text
          x={width - padX}
          y={passY - 5}
          textAnchor="end"
          className="fill-amber-600 dark:fill-amber-400 text-[9px] font-medium"
        >
          เกณฑ์ 80%
        </text>
      </svg>
    </div>
  );
}
