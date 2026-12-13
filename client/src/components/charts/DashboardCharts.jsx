import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const CHART_COLORS = ['#5367E8', '#12A8A0', '#6366F1', '#0EA5E9', '#F59E0B'];

export function RevenueAreaChart({ data = [], height = 280 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="nexoraPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#5367E8" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#5367E8" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="nexoraSecondary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#12A8A0" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#12A8A0" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6EAF0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#778398', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#778398', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E6EAF0',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke="#5367E8"
            strokeWidth={2.5}
            fill="url(#nexoraPrimary)"
          />
          <Area
            type="monotone"
            dataKey="target"
            name="Target"
            stroke="#12A8A0"
            strokeWidth={2}
            strokeDasharray="4 4"
            fill="url(#nexoraSecondary)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LeadSourceBarChart({ data = [], height = 280 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6EAF0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#778398', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#778398', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E6EAF0',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="leads" name="Leads" fill="#5367E8" radius={[8, 8, 0, 0]} />
          <Bar
            dataKey="converted"
            name="Converted"
            fill="#12A8A0"
            radius={[8, 8, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CampaignPerformanceChart({ data = [], height = 280 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E6EAF0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#778398', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#778398', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E6EAF0',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Bar dataKey="opened" name="Opens" fill="#5367E8" radius={[6, 6, 0, 0]} />
          <Bar dataKey="clicked" name="Clicks" fill="#12A8A0" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SegmentDonutChart({ data = [], height = 250 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={CHART_COLORS[idx % CHART_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E6EAF0',
              borderRadius: '12px',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
