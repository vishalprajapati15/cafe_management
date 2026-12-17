"use client";

import { useEffect, useState, useCallback } from "react";
import { FiDownload, FiEye, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { EntryRow, ServiceRow, UserRow } from "@/types";

export default function OwnerEntriesPage() {
  const [entries, setEntries] = useState<EntryRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [viewing, setViewing] = useState<EntryRow | null>(null);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [serviceId, setServiceId] = useState("all");
  const [userId, setUserId] = useState("all");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [sort, setSort] = useState("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setServices(j.services ?? []))
      .catch(() => { });
    fetch("/api/users")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setUsers(j.users ?? []))
      .catch(() => { });
  }, []);

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (search) sp.set("search", search);
    if (role !== "all") sp.set("role", role);
    if (serviceId !== "all") sp.set("serviceId", serviceId);
    if (userId !== "all") sp.set("userId", userId);
    if (paymentMethod !== "all") sp.set("paymentMethod", paymentMethod);
    if (dateFrom && dateTo) { sp.set("dateFrom", dateFrom); sp.set("dateTo", dateTo); }
    sp.set("sort", sort);
    sp.set("page", String(page));
    sp.set("limit", "15");
    return sp;
  }, [search, role, serviceId, userId, paymentMethod, sort, dateFrom, dateTo, page]);

  const load = useCallback(() => {
    setEntries(null);
    fetch(`/api/entries?${buildParams().toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load entries.");
        return j;
      })
      .then((j) => {
        setEntries(j.entries ?? []);
        setTotal(j.total ?? 0);
        setTotalPages(j.totalPages ?? 1);
      })
      .catch((err) => {
        setEntries([]);
        toast.error(err instanceof Error ? err.message : "Failed to load entries.");
      });
  }, [buildParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  function exportCsv() {
    const sp = buildParams();
    sp.set("format", "csv");
    sp.delete("page");
    sp.delete("limit");
    window.open(`/api/entries?${sp.toString()}`, "_blank");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">All entries</h1>
          <p className="text-sm text-muted-foreground">{total} entries matching your filters.</p>
        </div>
        <Button variant="outline" onClick={exportCsv}><FiDownload className="h-4 w-4" />Export CSV</Button>
      </div>

      <Card>
        <CardContent className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4 lg:grid-cols-7">
          <Input placeholder="Search service/form..." value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} className="col-span-2" />
          <Select value={role} onValueChange={(v) => { setPage(1); setRole(v); }}>
            <SelectTrigger><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All roles</SelectItem><SelectItem value="partner">Partner</SelectItem><SelectItem value="worker">Worker</SelectItem></SelectContent>
          </Select>
          <Select value={serviceId} onValueChange={(v) => { setPage(1); setServiceId(v); }}>
            <SelectTrigger><SelectValue placeholder="Service" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All services</SelectItem>
              {services.map((s) => <SelectItem key={s._id} value={s._id}>{s.serviceName}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={userId} onValueChange={(v) => { setPage(1); setUserId(v); }}>
            <SelectTrigger><SelectValue placeholder="User" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All users</SelectItem>
              {users.map((u) => <SelectItem key={u._id} value={u._id}>{u.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={paymentMethod} onValueChange={(v) => { setPage(1); setPaymentMethod(v); }}>
            <SelectTrigger><SelectValue placeholder="Payment method" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Cash &amp; UPI</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="upi">UPI</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v)}>
            <SelectTrigger><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem></SelectContent>
          </Select>
          <div className="col-span-2 flex items-center gap-2 lg:col-span-2">
            <Input type="date" value={dateFrom} onChange={(e) => { setPage(1); setDateFrom(e.target.value); }} />
            <span className="text-muted-foreground">to</span>
            <Input type="date" value={dateTo} onChange={(e) => { setPage(1); setDateTo(e.target.value); }} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Entries</CardTitle></CardHeader>
        <CardContent>
          {!entries ? (
            <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No entries match these filters.</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Form</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Partner share</TableHead>
                    <TableHead>Owner share</TableHead>
                    <TableHead>When</TableHead>
                    <TableHead className="text-right">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((e) => (
                    <TableRow key={e._id}>
                      <TableCell>
                        {typeof e.createdBy === "object" && e.createdBy ? e.createdBy.name : "—"}{" "}
                        <Badge variant="outline" className="ml-1 capitalize">{e.createdByRole}</Badge>
                      </TableCell>
                      <TableCell>{e.serviceName}</TableCell>
                      <TableCell className="text-muted-foreground">{e.formName || "—"}</TableCell>
                      <TableCell>{paiseToRupeesDisplay(e.amount)}</TableCell>
                      <TableCell><Badge variant={e.paymentMethod === "cash" ? "success" : "default"} className="uppercase">{e.paymentMethod ?? "—"}</Badge>
                      </TableCell>
                      <TableCell>{paiseToRupeesDisplay(e.partnerShare)}</TableCell>
                      <TableCell>{paiseToRupeesDisplay(e.ownerShare)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDateTimeIST(e.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => setViewing(e)}><FiEye className="h-4 w-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><FiChevronLeft className="h-4 w-4" /></Button>
                  <Button variant="outline" size="icon" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><FiChevronRight className="h-4 w-4" /></Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Entry details</DialogTitle></DialogHeader>
          {viewing && (
            <div className="space-y-2 text-sm">
              <Row label="Entry ID" value={viewing._id} />
              <Row label="User" value={typeof viewing.createdBy === "object" && viewing.createdBy ? viewing.createdBy.name : "—"} />
              <Row label="Role" value={viewing.createdByRole} />
              <Row label="Service" value={viewing.serviceName} />
              <Row label="Form name" value={viewing.formName || "—"} />
              <Row label="Amount" value={paiseToRupeesDisplay(viewing.amount)} />
              <Row label="Payment method" value={(viewing.paymentMethod ?? "—").toUpperCase()} />
              <Row label="Partner share" value={paiseToRupeesDisplay(viewing.partnerShare)} />
              <Row label="Owner share" value={paiseToRupeesDisplay(viewing.ownerShare)} />
              <Row label="Date &amp; time" value={formatDateTimeIST(viewing.createdAt)} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border/50 py-1.5">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
