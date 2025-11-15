"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { InvoiceCounts } from "@/lib/db/dashboard";

interface StatusPieChartProps {
  data: InvoiceCounts;
}

const COLORS = {
  paid: "#10B981",
  unpaid: "#F59E0B",
  sent: "#3B82F6",
  draft: "#6B7280",
  overdue: "#EF4444",
};

export default function StatusPieChart({ data }: StatusPieChartProps) {
  const chartData = [
    { name: "Paid", value: data.paid, color: COLORS.paid },
    { name: "Unpaid", value: data.unpaid, color: COLORS.unpaid },
    { name: "Sent", value: data.sent, color: COLORS.sent },
    { name: "Draft", value: data.draft, color: COLORS.draft },
    { name: "Overdue", value: data.overdue, color: COLORS.overdue },
  ].filter((item) => item.value > 0);

  if (chartData.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        No data available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          labelLine={true}
          label={({ name, percent, value }) => {
            // Only show label if slice is large enough (more than 5%)
            if (!percent || percent < 0.05) return "";
            return `${name}: ${value}`;
          }}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
          style={{
            fontSize: "13px",
            fontWeight: 600,
            fill: "#111827",
          }}
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: "white",
            border: "2px solid #e5e7eb",
            borderRadius: "8px",
            padding: "12px",
            boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
          }}
          itemStyle={{
            fontSize: "14px",
            fontWeight: 500,
            color: "#111827",
            padding: "4px 0",
          }}
          labelStyle={{
            fontSize: "14px",
            fontWeight: 600,
            color: "#111827",
            marginBottom: "8px",
          }}
          formatter={(value: number) => [`${value} invoices`, ""]}
        />
        <Legend
          wrapperStyle={{
            paddingTop: "20px",
            fontSize: "14px",
            fontWeight: 500,
          }}
          iconType="square"
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

