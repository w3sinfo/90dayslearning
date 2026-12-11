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

export function WeeklyPerformanceChart({
  data,
}: {
  data: {week: number; done: number; partial: number; focusHours: number; xp: number}[];
}) {
  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
          <XAxis dataKey="week" tickFormatter={(w) => `W${w}`} fontSize={12} />
          <YAxis fontSize={12} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="done" name="Done Days" fill="#0b6bff" radius={[6, 6, 0, 0]} />
          <Bar dataKey="partial" name="Partial Days" fill="#f59e0b" radius={[6, 6, 0, 0]} />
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
              <stop offset="5%" stopColor="#0b6bff" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#0b6bff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
          <XAxis dataKey="name" fontSize={12} />
          <YAxis fontSize={12} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Area
            type="monotone"
            dataKey="cumulativeXp"
            name="Cumulative XP"
            stroke="#0b6bff"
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
          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
          <XAxis dataKey="week" tickFormatter={(w) => `W${w}`} fontSize={12} />
          <YAxis fontSize={12} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="focusHours" name="Focus Hours" fill="#10b981" radius={[6, 6, 0, 0]} />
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
          <PolarGrid strokeOpacity={0.3} />
          <PolarAngleAxis dataKey="name" fontSize={11} />
          <PolarRadiusAxis domain={[0, 5]} tickCount={6} fontSize={10} />
          <Radar name="Start" dataKey="start" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} />
          <Radar name="Current" dataKey="current" stroke="#0b6bff" fill="#0b6bff" fillOpacity={0.3} />
          <Radar name="Target" dataKey="target" stroke="#10b981" fill="none" strokeDasharray="4 4" />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
