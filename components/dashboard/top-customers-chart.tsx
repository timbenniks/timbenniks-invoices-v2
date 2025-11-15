"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { TopCustomer } from "@/lib/db/dashboard";
import { formatCurrency } from "@/lib/utils/currency";

interface TopCustomersChartProps {
  data: TopCustomer[];
}

export default function TopCustomersChart({ data }: TopCustomersChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-gray-500">
        No customer data available
      </div>
    );
  }

  const chartData = data.map((customer) => ({
    name: customer.customerName.length > 15
      ? customer.customerName.substring(0, 15) + "..."
      : customer.customerName,
    fullName: customer.customerName,
    revenue: Number(customer.totalRevenue.toFixed(2)),
    invoices: customer.invoiceCount,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 30, left: 100, bottom: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          type="number"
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
        <YAxis
          dataKey="name"
          type="category"
          stroke="#374151"
          fontSize={14}
          fontWeight={500}
          tickLine={false}
          axisLine={{ stroke: "#d1d5db" }}
          tick={{ fill: "#374151" }}
          width={120}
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
            if (name === "revenue") {
              return [formatCurrency(value, "EUR"), "Revenue"];
            }
            return [value, "Invoices"];
          }}
          labelFormatter={(label, payload) => {
            if (payload && payload[0]) {
              return payload[0].payload.fullName;
            }
            return label;
          }}
        />
        <Bar dataKey="revenue" fill="#4F46E5" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

