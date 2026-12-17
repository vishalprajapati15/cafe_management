"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiList,
  FiDollarSign,
  FiUser,
  FiUserCheck,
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

interface PartnerDashboardData {
  today: {
    totalEntries: number;
    totalCollection: number;
    partnerShare: number;
    ownerShare: number;
    cashCollection: number;
    upiCollection: number;
  };
  month: {
    totalEntries: number;
    totalCollection: number;
    partnerEarnings: number;
  };
  expensesToday: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
    totalCount: number;
  };
  expensesMonth: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
    totalCount: number;
  };
  balances: {
    netCash: number;
    netUpi: number;
    netCollection: number;
    adjustedOwnerShare: number;
    adjustedOwnerShareCash: number;
    adjustedOwnerShareUpi: number;
    isCalculated: boolean;
  };
}

export default function PartnerDashboardPage() {
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    fetch("/api/dashboard/partner")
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
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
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
            Here&apos;s how today and this month look for you, including your personal expenses.
          </p>
        </div>
        <AddExpenseModal onCreated={() => setRefreshKey((k) => k + 1)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s Collection</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard index={0} label="Total entries" value={String(data.today.totalEntries)} icon={FiList} accent="secondary" />
          <StatCard index={1} label="Total collection" value={paiseToRupeesDisplay(data.today.totalCollection)} icon={FiDollarSign} accent="primary" />
          <StatCard index={2} label="Your share" value={paiseToRupeesDisplay(data.today.partnerShare)} icon={FiUser} accent="success" />
          <StatCard
            index={3}
            label="Owner share"
            value={paiseToRupeesDisplay(data.today.ownerShare)}
            subtitle={`After exp: ${paiseToRupeesDisplay(data.balances.adjustedOwnerShare)}`}
            icon={FiUserCheck}
            accent="warning"
          />
          <StatCard index={4} label="Today's Cash" value={paiseToRupeesDisplay(data.today.cashCollection)} icon={FiCreditCard} accent="success" />
          <StatCard index={5} label="Today's UPI" value={paiseToRupeesDisplay(data.today.upiCollection)} icon={FiSmartphone} accent="primary" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Today&apos;s Expenses &amp; Net Balances</CardTitle>
            <span className="text-xs text-muted-foreground">
              Calculated from your collections minus your recorded Cash/UPI expenses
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

      <Card>
        <CardHeader>
          <CardTitle>This month</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <StatCard index={0} label="Total entries" value={String(data.month.totalEntries)} icon={FiList} accent="secondary" />
          <StatCard index={1} label="Total collection" value={paiseToRupeesDisplay(data.month.totalCollection)} icon={FiDollarSign} accent="primary" />
          <StatCard index={2} label="Your earnings" value={paiseToRupeesDisplay(data.month.partnerEarnings)} icon={FiUser} accent="success" />
          <StatCard
            index={3}
            label="My Monthly Expenses"
            value={paiseToRupeesDisplay(data.expensesMonth.totalExpenses)}
            subtitle={`${data.expensesMonth.totalCount} entries`}
            icon={FiTrendingDown}
            accent="danger"
          />
        </CardContent>
      </Card>

      <ExpenseListSection
        mode="partner"
        title="My Personal Expense History"
        subtitle="Only expenses created by you are shown."
        refreshTrigger={refreshKey}
        limit={8}
      />
    </div>
  );
}
