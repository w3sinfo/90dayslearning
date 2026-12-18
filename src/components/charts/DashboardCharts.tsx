import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {SkillMetric} from '@/types';

const TOOLTIP_STYLE = {
  borderRadius: '12px',
  border: '1px solid rgba(38, 52, 77, 0.9)',
  backgroundColor: 'rgba(11, 21, 48, 0.94)',
  backdropFilter: 'blur(12px)',
  color: '#f8fafc',
  fontSize: '12px',
  boxShadow: '0 12px 28px -8px rgba(0, 0, 0, 0.5)',
};

export function WeeklyPerformanceChart({
  data,
}: {
  data: {week: number; done: number; partial: number; focusHours: number; xp: number}[];
}) {
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <defs>
            <linearGradient id="doneBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#2563EB" stopOpacity={0.85} />
            </linearGradient>
            <linearGradient id="partialBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.75} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
          <XAxis dataKey="week" tickFormatter={(w) => `W${w}`} fontSize={12} stroke="#94a3b8" />
          <YAxis fontSize={12} allowDecimals={false} stroke="#94a3b8" />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: 'rgba(14, 165, 233, 0.08)'}} />
          <Bar dataKey="done" name="Done Days" fill="url(#doneBarGrad)" radius={[6, 6, 0, 0]} />
          <Bar dataKey="partial" name="Partial Days" fill="url(#partialBarGrad)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function XpGrowthAreaChart({
  data,
}: {
  data: {week: number; xp: number; focusHours: number}[];
}) {
  let cumulative = 0;
  const series = data.map((d) => {
    cumulative += d.xp;
    return {name: `W${d.week}`, cumulativeXp: cumulative, focusHours: d.focusHours};
  });

  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series}>
          <defs>
            <linearGradient id="xpFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity={0.42} />
              <stop offset="55%" stopColor="#8B5CF6" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#080D1C" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="xpStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
          <XAxis dataKey="name" fontSize={12} stroke="#94a3b8" />
          <YAxis fontSize={12} stroke="#94a3b8" />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area
            type="monotone"
            dataKey="cumulativeXp"
            name="Cumulative XP"
            stroke="url(#xpStroke)"
            strokeWidth={2.5}
            fill="url(#xpFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FocusHoursBarChart({
  data,
}: {
  data: {week: number; focusHours: number}[];
}) {
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <defs>
            <linearGradient id="focusBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.95} />
              <stop offset="100%" stopColor="#10B981" stopOpacity={0.85} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
          <XAxis dataKey="week" tickFormatter={(w) => `W${w}`} fontSize={12} stroke="#94a3b8" />
          <YAxis fontSize={12} stroke="#94a3b8" />
          <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{fill: 'rgba(16, 185, 129, 0.08)'}} />
          <Bar dataKey="focusHours" name="Focus Hours" fill="url(#focusBarGrad)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillRadarChart({skills}: {skills: SkillMetric[]}) {
  return (
    <div className="h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={skills}>
          <PolarGrid strokeOpacity={0.22} />
          <PolarAngleAxis dataKey="name" fontSize={11} stroke="#94a3b8" />
          <PolarRadiusAxis domain={[0, 5]} tickCount={6} fontSize={10} stroke="#64748b" />
          <Radar name="Start" dataKey="start" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.15} />
          <Radar name="Current" dataKey="current" stroke="#22D3EE" fill="#0EA5E9" fillOpacity={0.32} />
          <Radar name="Target" dataKey="target" stroke="#10B981" fill="none" strokeDasharray="4 4" />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
