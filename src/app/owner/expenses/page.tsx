"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiTrendingDown,
  FiCreditCard,
  FiSmartphone,
  FiDollarSign,
  FiCalendar,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyRevenueExpenseChart,
  MonthlyExpenseTrendChart,
  ExpensePaymentPieChart,
  ExpenseCategoryBarChart,
  type DailyComparisonPoint,
  type MonthlyTrendPoint,
  type PaymentSplitPoint,
  type CategoryBreakdownPoint,
} from "@/components/charts/expense-charts";
import { ExpenseListSection } from "@/components/expenses/expense-list-section";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface PeriodMetrics {
  revenue: number;
  cashRevenue: number;
  upiRevenue: number;
  expenses: number;
  cashExpenses: number;
  upiExpenses: number;
  expenseCount: number;
  netCash: number;
  netUpi: number;
  netCollection: number;
}

interface SummaryResponse {
  today: PeriodMetrics;
  month: PeriodMetrics;
  custom: PeriodMetrics | null;
  charts: {
    dailyRevenueVsExpense: DailyComparisonPoint[];
    monthlyExpenseTrends: MonthlyTrendPoint[];
    paymentDistribution: PaymentSplitPoint[];
    categoryBreakdown: CategoryBreakdownPoint[];
  };
}

export default function OwnerExpensesPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const loadSummary = useCallback((from?: string, to?: string) => {
    const sp = new URLSearchParams();
    if (from && to) {
      sp.set("dateFrom", from);
      sp.set("dateTo", to);
    }
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    fetch(`/api/expenses/summary${qs}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load expense summary.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load expense summary.");
      });
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  function applyCustomRange() {
    if (!dateFrom || !dateTo) {
      toast.error("Select both start and end dates.");
      return;
    }
    loadSummary(dateFrom, dateTo);
  }

  function resetCustomRange() {
    setDateFrom("");
    setDateTo("");
    loadSummary();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Expense Management</h1>
          <p className="text-sm text-muted-foreground">
            Track all partner and worker expenses, calculated cash/UPI balances, and category trends.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-auto"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-auto"
          />
          <Button variant="outline" size="sm" onClick={applyCustomRange}>
            <FiCalendar className="h-4 w-4" />
            Apply Range
          </Button>
          {data?.custom && (
            <Button variant="ghost" size="sm" onClick={resetCustomRange}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {!data ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <>
          {data.custom && (
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle className="text-base">
                  Custom Range Summary ({dateFrom} to {dateTo})
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-5">
                <StatCard
                  label="Range Revenue"
                  value={paiseToRupeesDisplay(data.custom.revenue)}
                  icon={FiDollarSign}
                  accent="primary"
                />
                <StatCard
                  label="Range Expenses"
                  value={paiseToRupeesDisplay(data.custom.expenses)}
                  subtitle={`${data.custom.expenseCount} items`}
                  icon={FiTrendingDown}
                  accent="danger"
                />
                <StatCard
                  label="Cash Expenses"
                  value={paiseToRupeesDisplay(data.custom.cashExpenses)}
                  icon={FiCreditCard}
                  accent="warning"
                />
                <StatCard
                  label="UPI Expenses"
                  value={paiseToRupeesDisplay(data.custom.upiExpenses)}
                  icon={FiSmartphone}
                  accent="secondary"
                />
                <StatCard
                  label="Net Collection"
                  value={paiseToRupeesDisplay(data.custom.netCollection)}
                  subtitle="Calculated"
                  icon={FiDollarSign}
                  accent="success"
                />
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <StatCard
              index={0}
              label="Today's Expenses"
              value={paiseToRupeesDisplay(data.today.expenses)}
              subtitle={`${data.today.expenseCount} entries`}
              icon={FiTrendingDown}
              accent="danger"
            />
            <StatCard
              index={1}
              label="Today Cash Exp"
              value={paiseToRupeesDisplay(data.today.cashExpenses)}
              icon={FiCreditCard}
              accent="warning"
            />
            <StatCard
              index={2}
              label="Today UPI Exp"
              value={paiseToRupeesDisplay(data.today.upiExpenses)}
              icon={FiSmartphone}
              accent="secondary"
            />
            <StatCard
              index={3}
              label="Monthly Expenses"
              value={paiseToRupeesDisplay(data.month.expenses)}
              subtitle={`Cash ${paiseToRupeesDisplay(data.month.cashExpenses)} · UPI ${paiseToRupeesDisplay(data.month.upiExpenses)}`}
              icon={FiTrendingDown}
              accent="danger"
            />
            <StatCard
              index={4}
              label="Net Cash (Today)"
              value={paiseToRupeesDisplay(data.today.netCash)}
              subtitle="Calculated"
              icon={FiCreditCard}
              accent="success"
            />
            <StatCard
              index={5}
              label="Net UPI (Today)"
              value={paiseToRupeesDisplay(data.today.netUpi)}
              subtitle="Calculated"
              icon={FiSmartphone}
              accent="primary"
            />
          </div>

          <p className="text-xs text-muted-foreground">
            Note: Net Cash, Net UPI, and Net Collection are calculated balances (recorded collection minus recorded expenses for the period).
          </p>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Daily Revenue vs Expenses (Last 7 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <DailyRevenueExpenseChart data={data.charts.dailyRevenueVsExpense} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Monthly Expense Trends (Last 6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <MonthlyExpenseTrendChart data={data.charts.monthlyExpenseTrends} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Cash vs UPI Expenses (This Month)</CardTitle>
              </CardHeader>
              <CardContent>
                <ExpensePaymentPieChart data={data.charts.paymentDistribution} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Expense Category Breakdown (This Month)</CardTitle>
              </CardHeader>
              <CardContent>
                <ExpenseCategoryBarChart data={data.charts.categoryBreakdown} />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <ExpenseListSection
        mode="owner"
        title="All Shop Expenses"
        subtitle="Filter by date, creator, role, category, or payment method."
      />
    </div>
  );
}
