"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { format } from "date-fns";

const TOOLTIP_STYLE = {
  background: "#121A2B",
  border: "1px solid rgba(148,163,184,0.16)",
  borderRadius: 8,
};

const PIE_COLORS = ["#10B981", "#6366F1", "#06B6D4", "#F59E0B", "#EF4444"];

export interface DailyComparisonPoint {
  date: string;
  revenue: number; // paise
  expenses: number; // paise
  netCollection: number; // paise
}

export interface MonthlyTrendPoint {
  month: string;
  label: string;
  expenses: number; // paise
  cashExpenses: number; // paise
  upiExpenses: number; // paise
}

export interface PaymentSplitPoint {
  name: string;
  value: number; // paise
  count: number;
}

export interface CategoryBreakdownPoint {
  category: string;
  total: number; // paise
  count: number;
}

function toRupees(paise: number): number {
  return Math.round(paise / 100);
}

export function DailyRevenueExpenseChart({ data }: { data: DailyComparisonPoint[] }) {
  const formatted = data.map((d) => ({
    label: format(new Date(d.date + "T00:00:00"), "dd MMM"),
    Revenue: toRupees(d.revenue),
    Expenses: toRupees(d.expenses),
    Net: toRupees(d.netCollection),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#94A3B8" }} />
        <Bar dataKey="Revenue" fill="#6366F1" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Net" fill="#10B981" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyExpenseTrendChart({ data }: { data: MonthlyTrendPoint[] }) {
  const formatted = data.map((d) => ({
    label: d.label,
    Expenses: toRupees(d.expenses),
    Cash: toRupees(d.cashExpenses),
    UPI: toRupees(d.upiExpenses),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <LineChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#94A3B8" }} />
        <Line type="monotone" dataKey="Expenses" stroke="#EF4444" strokeWidth={2.5} dot={{ r: 3, fill: "#EF4444" }} />
        <Line type="monotone" dataKey="Cash" stroke="#10B981" strokeWidth={2} dot={{ r: 2.5, fill: "#10B981" }} />
        <Line type="monotone" dataKey="UPI" stroke="#06B6D4" strokeWidth={2} dot={{ r: 2.5, fill: "#06B6D4" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ExpensePaymentPieChart({ data }: { data: PaymentSplitPoint[] }) {
  const nonZero = data.filter((d) => d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-muted-foreground">
        No expense data yet for this period.
      </div>
    );
  }

  const formatted = nonZero.map((d) => ({
    name: d.name,
    value: toRupees(d.value),
    count: d.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <PieChart>
        <Pie
          data={formatted}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={58}
          outerRadius={92}
          paddingAngle={4}
        >
          {formatted.map((entry, idx) => (
            <Cell
              key={entry.name}
              fill={entry.name === "Cash" ? "#10B981" : entry.name === "UPI" ? "#6366F1" : PIE_COLORS[idx % PIE_COLORS.length]}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#94A3B8" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ExpenseCategoryBarChart({ data }: { data: CategoryBreakdownPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-muted-foreground">
        No categorized expenses yet for this period.
      </div>
    );
  }

  const formatted = data.map((d) => ({
    label: d.category,
    Amount: toRupees(d.total),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis
          dataKey="label"
          stroke="#94A3B8"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          interval={0}
          angle={-20}
          textAnchor="end"
          height={54}
        />
        <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Expenses"]}
        />
        <Bar dataKey="Amount" fill="#F59E0B" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
