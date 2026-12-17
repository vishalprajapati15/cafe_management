"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateIST, formatTimeIST } from "@/lib/date-utils";
import type { EntryRow } from "@/types";

export default function PartnerEntriesPage() {
  const [entries, setEntries] = useState<EntryRow[] | null>(null);

  useEffect(() => {
    fetch("/api/entries?limit=100")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load entries.");
        return j;
      })
      .then((j) => setEntries(j.entries ?? []))
      .catch((err) => {
        setEntries([]);
        toast.error(err instanceof Error ? err.message : "Failed to load entries.");
      });
  }, []);

  const totals = (entries ?? []).reduce(
    (acc, e) => ({
      count: acc.count + 1,
      amount: acc.amount + e.amount,
      partnerShare: acc.partnerShare + e.partnerShare,
      ownerShare: acc.ownerShare + e.ownerShare,
    }),
    { count: 0, amount: 0, partnerShare: 0, ownerShare: 0 }
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Today&apos;s entries</h1>
        <p className="text-sm text-muted-foreground">Every entry you&apos;ve logged today, with running totals.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Entries</CardTitle></CardHeader>
        <CardContent>
          {!entries ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No entries logged yet today.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Form</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Your share</TableHead>
                  <TableHead>Owner share</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((e) => (
                  <TableRow key={e._id}>
                    <TableCell>{e.serviceName}</TableCell>
                    <TableCell className="text-muted-foreground">{e.formName || "—"}</TableCell>
                    <TableCell>{paiseToRupeesDisplay(e.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={e.paymentMethod === "cash" ? "success" : "default"} className="uppercase">
                        {e.paymentMethod ?? "—"}
                      </Badge>
                    </TableCell>
                    <TableCell>{paiseToRupeesDisplay(e.partnerShare)}</TableCell>
                    <TableCell>{paiseToRupeesDisplay(e.ownerShare)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDateIST(e.createdAt)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatTimeIST(e.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <tfoot>
                <TableRow className="border-t-2 border-border font-semibold">
                  <TableCell colSpan={2}>Total ({totals.count} entries)</TableCell>
                  <TableCell>{paiseToRupeesDisplay(totals.amount)}</TableCell>
                  <TableCell />
                  <TableCell>{paiseToRupeesDisplay(totals.partnerShare)}</TableCell>
                  <TableCell>{paiseToRupeesDisplay(totals.ownerShare)}</TableCell>
                  <TableCell colSpan={2} />
                </TableRow>
              </tfoot>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
