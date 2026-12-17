"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiDownload,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiSmartphone,
} from "react-icons/fi";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EXPENSE_CATEGORIES } from "@/lib/validations/expense";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateIST, formatTimeIST, formatDateTimeIST } from "@/lib/date-utils";
import type { ExpenseRow, UserRow } from "@/types";

interface ExpenseSummary {
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  count: number;
}

interface ExpenseListSectionProps {
  mode: "owner" | "partner" | "worker";
  title?: string;
  subtitle?: string;
  defaultPeriod?: "today" | "month" | "all";
  todayOnly?: boolean;
  refreshTrigger?: number;
  limit?: number;
}

export function ExpenseListSection({
  mode,
  title = mode === "owner" ? "Shop Expenses" : "My Expense History",
  subtitle,
  defaultPeriod = "all",
  todayOnly = false,
  refreshTrigger = 0,
  limit = 10,
}: ExpenseListSectionProps) {
  const [expenses, setExpenses] = useState<ExpenseRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [summary, setSummary] = useState<ExpenseSummary>({
    totalAmount: 0,
    cashAmount: 0,
    upiAmount: 0,
    count: 0,
  });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [viewing, setViewing] = useState<ExpenseRow | null>(null);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [userId, setUserId] = useState("all");
  const [category, setCategory] = useState("all");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [period, setPeriod] = useState<string>(todayOnly ? "today" : defaultPeriod);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (mode !== "owner") return;
    fetch("/api/users")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setUsers(j.users ?? []))
      .catch(() => { });
  }, [mode]);

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (search.trim()) sp.set("search", search.trim());
    if (mode === "owner") {
      if (role !== "all") sp.set("role", role);
      if (userId !== "all") sp.set("userId", userId);
    }
    if (category !== "all") sp.set("category", category);
    if (paymentMethod !== "all") sp.set("paymentMethod", paymentMethod);

    if (todayOnly) {
      sp.set("period", "today");
    } else if (dateFrom && dateTo) {
      sp.set("dateFrom", dateFrom);
      sp.set("dateTo", dateTo);
    } else if (period !== "all") {
      sp.set("period", period);
    }

    sp.set("sort", sort);
    sp.set("page", String(page));
    sp.set("limit", String(limit));
    return sp;
  }, [search, mode, role, userId, category, paymentMethod, todayOnly, dateFrom, dateTo, period, sort, page, limit]);

  const load = useCallback(() => {
    setExpenses(null);
    fetch(`/api/expenses?${buildParams().toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load expenses.");
        return j;
      })
      .then((j) => {
        setExpenses(j.expenses ?? []);
        setTotal(j.total ?? 0);
        setTotalPages(j.totalPages ?? 1);
        if (j.summary) setSummary(j.summary);
      })
      .catch((err) => {
        setExpenses([]);
        toast.error(err instanceof Error ? err.message : "Failed to load expenses.");
      });
  }, [buildParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load, refreshTrigger]);

  function exportCsv() {
    const sp = buildParams();
    sp.set("format", "csv");
    sp.delete("page");
    sp.delete("limit");
    window.open(`/api/expenses?${sp.toString()}`, "_blank");
  }

  function clearFilters() {
    setSearch("");
    setRole("all");
    setUserId("all");
    setCategory("all");
    setPaymentMethod("all");
    setPeriod(todayOnly ? "today" : defaultPeriod);
    setDateFrom("");
    setDateTo("");
    setSort("newest");
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">
            {subtitle ?? `${total} expense record${total === 1 ? "" : "s"} matching your filters.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card/60 px-3 py-1.5 text-xs">
            <span className="text-muted-foreground">Filtered Total:</span>
            <span className="font-semibold text-foreground">
              {paiseToRupeesDisplay(summary.totalAmount)}
            </span>
            <span className="text-muted-foreground">| Cash:</span>
            <span className="font-medium text-success">
              {paiseToRupeesDisplay(summary.cashAmount)}
            </span>
            <span className="text-muted-foreground">| UPI:</span>
            <span className="font-medium text-primary">
              {paiseToRupeesDisplay(summary.upiAmount)}
            </span>
          </div>
          {mode === "owner" && (
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <FiDownload className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder={
              mode === "owner"
                ? "Search title, note, name, @username..."
                : "Search expense title or note..."
            }
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />

          <Select
            value={category}
            onValueChange={(v) => {
              setPage(1);
              setCategory(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {EXPENSE_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={paymentMethod}
            onValueChange={(v) => {
              setPage(1);
              setPaymentMethod(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Payment method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Cash &amp; UPI</SelectItem>
              <SelectItem value="cash">Cash only</SelectItem>
              <SelectItem value="upi">UPI only</SelectItem>
            </SelectContent>
          </Select>

          {mode === "owner" && (
            <>
              <Select
                value={role}
                onValueChange={(v) => {
                  setPage(1);
                  setRole(v);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All roles</SelectItem>
                  <SelectItem value="partner">Partner</SelectItem>
                  <SelectItem value="worker">Worker</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={userId}
                onValueChange={(v) => {
                  setPage(1);
                  setUserId(v);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Creator" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All creators</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}

          {!todayOnly && (
            <Select
              value={dateFrom && dateTo ? "custom" : period}
              onValueChange={(v) => {
                setPage(1);
                if (v !== "custom") {
                  setDateFrom("");
                  setDateTo("");
                  setPeriod(v);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">Last 7 days</SelectItem>
                <SelectItem value="month">This month</SelectItem>
                {dateFrom && dateTo && <SelectItem value="custom">Custom range</SelectItem>}
              </SelectContent>
            </Select>
          )}

          {!todayOnly && (
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setPage(1);
                  setDateFrom(e.target.value);
                }}
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setPage(1);
                  setDateTo(e.target.value);
                }}
              />
            </div>
          )}

          <div className="flex items-center gap-2">
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger>
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Expense Records</CardTitle>
        </CardHeader>
        <CardContent>
          {!expenses ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : expenses.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No expenses found for the selected filters.
            </p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Expense</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    {mode === "owner" && <TableHead>Created by</TableHead>}
                    {mode === "owner" && <TableHead>Role</TableHead>}
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead className="text-right">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((exp) => (
                    <TableRow key={exp._id}>
                      <TableCell>
                        <p className="font-medium text-foreground">{exp.title}</p>
                        {exp.description && (
                          <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                            {exp.description}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{exp.category}</Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-danger">
                        {paiseToRupeesDisplay(exp.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={exp.paymentMethod === "cash" ? "success" : "default"}
                          className="gap-1 uppercase"
                        >
                          {exp.paymentMethod === "cash" ? (
                            <FiCreditCard className="h-3 w-3" />
                          ) : (
                            <FiSmartphone className="h-3 w-3" />
                          )}
                          {exp.paymentMethod}
                        </Badge>
                      </TableCell>
                      {mode === "owner" && (
                        <TableCell>
                          <p className="font-medium leading-tight">{exp.createdByName}</p>
                          <p className="text-xs text-muted-foreground">@{exp.createdByUsername}</p>
                        </TableCell>
                      )}
                      {mode === "owner" && (
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {exp.createdByRole}
                          </Badge>
                        </TableCell>
                      )}
                      <TableCell className="text-muted-foreground">
                        {formatDateIST(exp.createdAt)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatTimeIST(exp.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => setViewing(exp)}>
                          <FiEye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Page {page} of {totalPages} ({total} total)
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <FiChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <FiChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Expense Details</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2 text-sm">
              <DetailRow label="Title" value={viewing.title} />
              <DetailRow label="Category" value={viewing.category} />
              <DetailRow label="Amount" value={paiseToRupeesDisplay(viewing.amount)} />
              <DetailRow label="Payment Method" value={viewing.paymentMethod.toUpperCase()} />
              <DetailRow label="Description" value={viewing.description || "—"} />
              {mode === "owner" && (
                <>
                  <DetailRow label="Created By" value={`${viewing.createdByName} (@${viewing.createdByUsername})`} />
                  <DetailRow label="Role" value={viewing.createdByRole} />
                </>
              )}
              <DetailRow label="Date & Time" value={formatDateTimeIST(viewing.createdAt)} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/50 py-1.5">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium capitalize">{value}</span>
    </div>
  );
}
