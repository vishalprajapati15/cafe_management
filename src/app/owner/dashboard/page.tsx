"use client";

import { useEffect, useState } from "react";
import {
  FiDollarSign,
  FiCreditCard,
  FiSmartphone,
  FiTrendingDown,
  FiUsers,
  FiUser,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface UserTodayRow {
  _id: string;
  name: string;
  username: string;
  collectionCash: number;
  collectionUpi: number;
  collectionTotal: number;
  expenseCash: number;
  expenseUpi: number;
  expenseTotal: number;
}

interface OwnerDashboardData {
  today: {
    totalCollection: number;
    cashCollection: number;
    upiCollection: number;
  };
  expensesToday: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
  };
  balances: {
    netCash: number;
    netUpi: number;
    netCollection: number;
  };
  partnerBreakdown: UserTodayRow[];
  workerBreakdown: UserTodayRow[];
}

function sumRows(rows: UserTodayRow[]) {
  return rows.reduce(
    (acc, r) => ({
      collectionCash: acc.collectionCash + r.collectionCash,
      collectionUpi: acc.collectionUpi + r.collectionUpi,
      collectionTotal: acc.collectionTotal + r.collectionTotal,
      expenseCash: acc.expenseCash + r.expenseCash,
      expenseUpi: acc.expenseUpi + r.expenseUpi,
      expenseTotal: acc.expenseTotal + r.expenseTotal,
    }),
    {
      collectionCash: 0,
      collectionUpi: 0,
      collectionTotal: 0,
      expenseCash: 0,
      expenseUpi: 0,
      expenseTotal: 0,
    }
  );
}

function BreakdownTable({
  title,
  icon: Icon,
  rows,
  emptyLabel,
  totalLabel,
}: {
  title: string;
  icon: typeof FiUser;
  rows: UserTodayRow[];
  emptyLabel: string;
  totalLabel: string;
}) {
  const totals = sumRows(rows);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Icon className="h-4 w-4 text-primary" />
            {title}
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            {rows.length} {totalLabel}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="text-right">Cash Coll.</TableHead>
                  <TableHead className="text-right">UPI Coll.</TableHead>
                  <TableHead className="text-right">Total Coll.</TableHead>
                  <TableHead className="text-right">Cash Exp.</TableHead>
                  <TableHead className="text-right">UPI Exp.</TableHead>
                  <TableHead className="text-right">Total Exp.</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r._id}>
                    <TableCell>
                      <p className="font-medium leading-tight">{r.name}</p>
                      <p className="text-xs text-muted-foreground">@{r.username}</p>
                    </TableCell>
                    <TableCell className="text-right text-success">
                      {paiseToRupeesDisplay(r.collectionCash)}
                    </TableCell>
                    <TableCell className="text-right text-primary">
                      {paiseToRupeesDisplay(r.collectionUpi)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {paiseToRupeesDisplay(r.collectionTotal)}
                    </TableCell>
                    <TableCell className="text-right text-warning">
                      {paiseToRupeesDisplay(r.expenseCash)}
                    </TableCell>
                    <TableCell className="text-right text-secondary">
                      {paiseToRupeesDisplay(r.expenseUpi)}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-danger">
                      {paiseToRupeesDisplay(r.expenseTotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <tfoot>
                <TableRow className="border-t-2 border-border bg-white/5 font-semibold">
                  <TableCell>
                    Total ({rows.length} {totalLabel})
                  </TableCell>
                  <TableCell className="text-right text-success">
                    {paiseToRupeesDisplay(totals.collectionCash)}
                  </TableCell>
                  <TableCell className="text-right text-primary">
                    {paiseToRupeesDisplay(totals.collectionUpi)}
                  </TableCell>
                  <TableCell className="text-right">
                    {paiseToRupeesDisplay(totals.collectionTotal)}
                  </TableCell>
                  <TableCell className="text-right text-warning">
                    {paiseToRupeesDisplay(totals.expenseCash)}
                  </TableCell>
                  <TableCell className="text-right text-secondary">
                    {paiseToRupeesDisplay(totals.expenseUpi)}
                  </TableCell>
                  <TableCell className="text-right text-danger">
                    {paiseToRupeesDisplay(totals.expenseTotal)}
                  </TableCell>
                </TableRow>
              </tfoot>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function OwnerDashboardPage() {
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/owner")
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
      <div>
        <h1 className="text-xl font-semibold">Dashboard overview</h1>
        <p className="text-sm text-muted-foreground">
          Today&apos;s calculated net balances, expenses, and partner/worker breakdown.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          index={0}
          label="Today Net Revenue"
          value={paiseToRupeesDisplay(data.balances.netCollection)}
          subtitle={`Gross: ${paiseToRupeesDisplay(data.today.totalCollection)}`}
          icon={FiDollarSign}
          accent="primary"
        />
        <StatCard
          index={1}
          label="Today's Net Cash Balance"
          value={paiseToRupeesDisplay(data.balances.netCash)}
          subtitle={`Cash Coll: ${paiseToRupeesDisplay(data.today.cashCollection)}`}
          icon={FiCreditCard}
          accent="success"
        />
        <StatCard
          index={2}
          label="Today's Net UPI Balance"
          value={paiseToRupeesDisplay(data.balances.netUpi)}
          subtitle={`UPI Coll: ${paiseToRupeesDisplay(data.today.upiCollection)}`}
          icon={FiSmartphone}
          accent="secondary"
        />
        <StatCard
          index={3}
          label="Today's All Expenses"
          value={paiseToRupeesDisplay(data.expensesToday.totalExpenses)}
          icon={FiTrendingDown}
          accent="danger"
        />
        <StatCard
          index={4}
          label="Today's Cash Expense"
          value={paiseToRupeesDisplay(data.expensesToday.cashExpenses)}
          icon={FiCreditCard}
          accent="warning"
        />
        <StatCard
          index={5}
          label="Today's UPI Expense"
          value={paiseToRupeesDisplay(data.expensesToday.upiExpenses)}
          icon={FiSmartphone}
          accent="secondary"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <BreakdownTable
          title="Partners (Today)"
          icon={FiUser}
          rows={data.partnerBreakdown}
          emptyLabel="No partners found in your shop."
          totalLabel="Partners"
        />
        <BreakdownTable
          title="Workers (Today)"
          icon={FiUsers}
          rows={data.workerBreakdown}
          emptyLabel="No workers found in your shop."
          totalLabel="Workers"
        />
      </div>
    </div>
  );
}
