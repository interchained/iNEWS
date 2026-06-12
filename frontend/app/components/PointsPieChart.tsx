'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface PointsPieChartProps {
  pointsConfig: {
    breakdown: {
      base: { IGP: number };
      p2p: { IGP: number };
      rpc: { IGP: number };
    };
  };
}

export default function PointsPieChart({ pointsConfig }: PointsPieChartProps) {
  const data = [
    { name: 'Base IGP', value: pointsConfig.breakdown.base.IGP, color: '#f0b90b' },
    { name: 'P2P Bonus', value: pointsConfig.breakdown.p2p.IGP, color: '#3861fb' },
    { name: 'RPC Bonus', value: pointsConfig.breakdown.rpc.IGP, color: '#c969f8' },
  ];

  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }: any) => {
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);

    return (
      <text 
        x={x} 
        y={y} 
        fill="#e3e5e8" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        style={{ fontSize: '14px', fontWeight: 600 }}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div style={{ width: '100%', height: '240px' }}>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={50}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
            label={renderLabel}
            labelLine={false}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: number) => `${value} IGP/hr`}
            contentStyle={{ 
              background: 'rgba(26, 31, 46, 0.95)', 
              border: '1px solid rgba(240, 185, 11, 0.3)',
              borderRadius: '8px',
              color: '#e3e5e8'
            }}
          />
          <Legend 
            iconType="circle"
            formatter={(value) => <span style={{ color: '#e3e5e8', fontSize: '12px' }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
