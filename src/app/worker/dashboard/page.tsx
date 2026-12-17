"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiList,
  FiDollarSign,
  FiCreditCard,
  FiSmartphone,
  FiTrendingDown,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AddExpenseModal } from "@/components/forms/add-expense-modal";
import { ExpenseListSection } from "@/components/expenses/expense-list-section";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface WorkerDashboardData {
  today: {
    totalEntries: number;
    totalCollection: number;
    cashCollection: number;
    upiCollection: number;
  };
  expensesToday: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
    totalCount: number;
  };
  balances: {
    netCash: number;
    netUpi: number;
    netCollection: number;
    isCalculated: boolean;
  };
}

export default function WorkerDashboardPage() {
  const [data, setData] = useState<WorkerDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    fetch("/api/dashboard/worker")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load dashboard.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Failed to load dashboard.";
        setError(msg);
        toast.error(msg);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (error) {
    return <p className="py-12 text-center text-sm text-danger">{error}</p>;
  }

  if (!data) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Welcome back</h1>
          <p className="text-sm text-muted-foreground">
            Here&apos;s today&apos;s summary of your collections and personal expenses.
          </p>
        </div>
        <AddExpenseModal onCreated={() => setRefreshKey((k) => k + 1)} />
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard index={0} label="Today's entries" value={String(data.today.totalEntries)} icon={FiList} accent="secondary" />
        <StatCard index={1} label="Today's collection" value={paiseToRupeesDisplay(data.today.totalCollection)} icon={FiDollarSign} accent="primary" />
        <StatCard index={2} label="Today's Cash" value={paiseToRupeesDisplay(data.today.cashCollection)} icon={FiCreditCard} accent="success" />
        <StatCard index={3} label="Today's UPI" value={paiseToRupeesDisplay(data.today.upiCollection)} icon={FiSmartphone} accent="primary" />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Today&apos;s Expenses &amp; Net Balances</CardTitle>
            <span className="text-xs text-muted-foreground">
              Calculated from your today&apos;s Cash/UPI collections minus your recorded expenses
            </span>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard
            index={0}
            label="My Expenses"
            value={paiseToRupeesDisplay(data.expensesToday.totalExpenses)}
            subtitle={`${data.expensesToday.totalCount} today`}
            icon={FiTrendingDown}
            accent="danger"
          />
          <StatCard
            index={1}
            label="Cash Expenses"
            value={paiseToRupeesDisplay(data.expensesToday.cashExpenses)}
            icon={FiCreditCard}
            accent="warning"
          />
          <StatCard
            index={2}
            label="UPI Expenses"
            value={paiseToRupeesDisplay(data.expensesToday.upiExpenses)}
            icon={FiSmartphone}
            accent="secondary"
          />
          <StatCard
            index={3}
            label="Net Cash"
            value={paiseToRupeesDisplay(data.balances.netCash)}
            subtitle="Calculated"
            icon={FiCreditCard}
            accent="success"
          />
          <StatCard
            index={4}
            label="Net UPI"
            value={paiseToRupeesDisplay(data.balances.netUpi)}
            subtitle="Calculated"
            icon={FiSmartphone}
            accent="primary"
          />
          <StatCard
            index={5}
            label="Net Collection"
            value={paiseToRupeesDisplay(data.balances.netCollection)}
            subtitle="Calculated"
            icon={FiDollarSign}
            accent="success"
          />
        </CardContent>
      </Card>

      <ExpenseListSection
        mode="worker"
        title="Today's Personal Expense History"
        subtitle="Only expenses you recorded today are shown on your dashboard."
        todayOnly={true}
        refreshTrigger={refreshKey}
        limit={10}
      />
    </div>
  );
}
