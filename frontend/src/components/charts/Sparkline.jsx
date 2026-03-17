import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function Sparkline({ data }) {
  const d = (data || []).map((p) => ({
    x: new Date(p.date).toLocaleDateString('en-IN', {
      month: 'short',
      day: '2-digit',
    }),
    y: p.value,
  }));
  return (
    <div style={{ width: '100%', height: 120 }}>
      <ResponsiveContainer>
        <AreaChart data={d} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="c" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#5c6ac4" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#5c6ac4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="x" hide />
          <YAxis hide />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="y"
            stroke="#5c6ac4"
            fill="url(#c)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
