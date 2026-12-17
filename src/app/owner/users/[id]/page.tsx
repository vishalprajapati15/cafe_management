"use client";
import { FiArrowLeft, FiDollarSign, FiCalendar, FiTrendingDown } from "react-icons/fi";
import { StatCard } from "@/components/shared/stat-card";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { UserRow, EntryRow } from "@/types";

export default function UserProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [user, setUser] = useState<UserRow | null>(null);
  const [entries, setEntries] = useState<EntryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/users/${params.id}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "User not found.");
        return j;
      })
      .then((j) => setUser(j.user ?? null))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "User not found.";
        setError(msg);
        toast.error(msg);
      });

    fetch(`/api/entries?userId=${params.id}&limit=50`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load entries.");
        return j;
      })
      .then((j) => setEntries(j.entries ?? []))
      .catch(() => setEntries([]));
  }, [params.id]);

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => router.back()} className="-ml-2">
        <FiArrowLeft className="h-4 w-4" />Back
      </Button>

      {error ? (
        <p className="py-12 text-center text-sm text-danger">{error}</p>
      ) : !user ? (
        <Skeleton className="h-32" />
      ) : (
        <>
          <Card>
            <CardHeader><CardTitle>{user.name}</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
              <div><p className="text-xs text-muted-foreground">Name</p><p className="font-medium">{user.name}</p></div>
              <div><p className="text-xs text-muted-foreground">Email</p><p>{user.email}</p></div>
              <div><p className="text-xs text-muted-foreground">Mobile</p><p>{user.mobile}</p></div>
              <div><p className="text-xs text-muted-foreground">Username</p><p>{user.username || "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Role</p><Badge variant="outline" className="capitalize">{user.role}</Badge></div>
              <div><p className="text-xs text-muted-foreground">Shop name</p><p>{user.shopName || "—"}</p></div>
              <div><p className="text-xs text-muted-foreground">Status</p><Badge variant={user.isActive ? "success" : "destructive"}>{user.isActive ? "Active" : "Inactive"}</Badge></div>
              <div><p className="text-xs text-muted-foreground">Created at</p><p>{formatDateTimeIST(user.createdAt)}</p></div>
              <div><p className="text-xs text-muted-foreground">Updated at</p><p>{user.updatedAt ? formatDateTimeIST(user.updatedAt) : "—"}</p></div>
              <div className="col-span-2 md:col-span-3"><p className="text-xs text-muted-foreground">Address</p><p>{user.address || "—"}</p></div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Today's Collection"
              value={paiseToRupeesDisplay(user.todayCollection ?? 0)}
              subtitle={`Cash: ${paiseToRupeesDisplay(user.todayCashCollection ?? 0)}, UPI: ${paiseToRupeesDisplay(user.todayUpiCollection ?? 0)}`}
              icon={FiDollarSign}
              accent="primary"
              index={0}
            />
            <StatCard
              label="This Month's Collection"
              value={paiseToRupeesDisplay(user.thisMonthCollection ?? 0)}
              subtitle={`Cash: ${paiseToRupeesDisplay(user.thisMonthCashCollection ?? 0)}, UPI: ${paiseToRupeesDisplay(user.thisMonthUpiCollection ?? 0)}`}
              icon={FiCalendar}
              accent="secondary"
              index={1}
            />
            <StatCard
              label="Today's Expense"
              value={paiseToRupeesDisplay(user.todayExpense ?? 0)}
              subtitle={`Cash: ${paiseToRupeesDisplay(user.todayCashExpense ?? 0)}, UPI: ${paiseToRupeesDisplay(user.todayUpiExpense ?? 0)}`}
              icon={FiTrendingDown}
              accent="warning"
              index={2}
            />
            <StatCard
              label="This Month Total Expense"
              value={paiseToRupeesDisplay(user.thisMonthExpense ?? 0)}
              subtitle={`Cash: ${paiseToRupeesDisplay(user.thisMonthCashExpense ?? 0)}, UPI: ${paiseToRupeesDisplay(user.thisMonthUpiExpense ?? 0)}`}
              icon={FiTrendingDown}
              accent="danger"
              index={3}
            />
          </div>
        </>
      )}

      <Card>
        <CardHeader><CardTitle>Entry history</CardTitle></CardHeader>
        <CardContent>
          {!entries ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No entries from this user yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Payment</TableHead>
                  {user?.role !== "worker" && <TableHead>Partner share</TableHead>}
                  <TableHead>Owner share</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e._id}>
                    <TableCell>{e.serviceName}</TableCell>
                    <TableCell>{paiseToRupeesDisplay(e.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={e.paymentMethod === "cash" ? "success" : "default"} className="uppercase">
                        {e.paymentMethod ?? "—"}
                      </Badge>
                    </TableCell>
                    {user?.role !== "worker" && <TableCell>{paiseToRupeesDisplay(e.partnerShare)}</TableCell>}
                    <TableCell>{paiseToRupeesDisplay(e.ownerShare)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTimeIST(e.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
