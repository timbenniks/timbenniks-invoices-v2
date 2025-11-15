"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Dot,
} from "recharts";
import { formatCurrency } from "@/lib/utils/currency";

interface AverageInvoiceData {
  year: number;
  average: number;
  count: number;
}

interface AverageInvoiceChartProps {
  data: AverageInvoiceData[];
}

export default function AverageInvoiceChart({ data }: AverageInvoiceChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        No data available
      </div>
    );
  }

  const chartData = data.map((item) => ({
    year: item.year.toString(),
    average: Number(item.average.toFixed(2)),
    count: item.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="year"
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
          formatter={(value: number, name: string) => {
            if (name === "average") {
              return [formatCurrency(value, "EUR"), "Average Invoice Value"];
            }
            return value;
          }}
          labelFormatter={(label) => `Year: ${label}`}
        />
        <Line
          type="monotone"
          dataKey="average"
          stroke="#4F46E5"
          strokeWidth={3}
          dot={{ fill: "#4F46E5", r: 6, strokeWidth: 2, stroke: "#fff" }}
          activeDot={{ r: 8, strokeWidth: 2, stroke: "#fff" }}
          name="Average Invoice Value"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

