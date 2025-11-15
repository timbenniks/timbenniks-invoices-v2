"use client";

import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { MonthlyRevenue } from "@/lib/db/dashboard";
import { formatCurrency } from "@/lib/utils/currency";

interface MonthlyRevenueChartProps {
  data: MonthlyRevenue[];
}

export default function MonthlyRevenueChart({ data }: MonthlyRevenueChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        No data available
      </div>
    );
  }

  const chartData = data.map((item) => ({
    month: item.month.split(" ")[0], // Just the month name
    total: Number(item.total.toFixed(2)),
    paid: Number(item.paid.toFixed(2)),
    unpaid: Number(item.unpaid.toFixed(2)),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
        <defs>
          <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="colorPaid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="month"
          stroke="#374151"
          fontSize={14}
          fontWeight={500}
          tickLine={false}
          axisLine={{ stroke: "#d1d5db" }}
          tick={{ fill: "#374151" }}
        />
        <YAxis
          stroke="#374151"
          fontSize={14}
          fontWeight={500}
          tickLine={false}
          axisLine={{ stroke: "#d1d5db" }}
          tick={{ fill: "#374151" }}
          tickFormatter={(value) => {
            if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
            return value.toString();
          }}
        />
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
          formatter={(value: number) => formatCurrency(value, "EUR")}
        />
        <Legend
          wrapperStyle={{
            paddingTop: "20px",
            fontSize: "14px",
            fontWeight: 500,
          }}
          iconType="square"
        />
        <Area
          type="monotone"
          dataKey="total"
          stroke="#4F46E5"
          strokeWidth={2}
          fillOpacity={1}
          fill="url(#colorTotal)"
          name="Total"
        />
        <Area
          type="monotone"
          dataKey="paid"
          stroke="#10B981"
          strokeWidth={2}
          fillOpacity={1}
          fill="url(#colorPaid)"
          name="Paid"
        />
        <Line
          type="monotone"
          dataKey="unpaid"
          stroke="#F59E0B"
          strokeWidth={2}
          dot={false}
          name="Unpaid"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

