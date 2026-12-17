"use client";

import { useEffect, useState, useCallback } from "react";
import { FiList, FiDollarSign, FiUser, FiUserCheck } from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CollectionLineChart } from "@/components/charts/collection-line-chart";
import { RevenueBarChart } from "@/components/charts/revenue-bar-chart";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface PerformanceData {
  summary: { totalEntries: number; totalCollection: number; partnerShare: number; ownerShare: number };
  dailyCollection: { date: string; total: number }[];
  serviceWise: { service: string; total: number; partnerShare: number }[];
  monthlyEarnings: { month: string; partnerEarnings: number }[];
}

export default function PartnerPerformancePage() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState<PerformanceData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setData(null);
    setError(null);
    const sp = new URLSearchParams();
    if (dateFrom && dateTo) { sp.set("dateFrom", dateFrom); sp.set("dateTo", dateTo); }
    fetch(`/api/dashboard/partner/performance?${sp.toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load performance.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Failed to load performance.";
        setError(msg);
        toast.error(msg);
      });
  }, [dateFrom, dateTo]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">My performance</h1>
          <p className="text-sm text-muted-foreground">Defaults to this month — filter by any date range.</p>
        </div>
        <div className="flex items-center gap-2">
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          <span className="text-muted-foreground">to</span>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          <Button variant="outline" onClick={load}>Apply</Button>
        </div>
      </div>

      {error ? (
        <p className="py-12 text-center text-sm text-danger">{error}</p>
      ) : !data ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard index={0} label="Total entries" value={String(data.summary.totalEntries)} icon={FiList} accent="secondary" />
            <StatCard index={1} label="Total collection" value={paiseToRupeesDisplay(data.summary.totalCollection)} icon={FiDollarSign} accent="primary" />
            <StatCard index={2} label="Your share" value={paiseToRupeesDisplay(data.summary.partnerShare)} icon={FiUser} accent="success" />
            <StatCard index={3} label="Owner share" value={paiseToRupeesDisplay(data.summary.ownerShare)} icon={FiUserCheck} accent="warning" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Daily collection</CardTitle></CardHeader>
              <CardContent>
                {data.dailyCollection.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No entries in this period.</p>
                ) : (
                  <CollectionLineChart data={data.dailyCollection} />
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Service-wise performance</CardTitle></CardHeader>
              <CardContent>
                {data.serviceWise.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No entries in this period.</p>
                ) : (
                  <RevenueBarChart data={data.serviceWise.map((s) => ({ label: s.service, total: s.total }))} color="#06B6D4" />
                )}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Monthly earnings history</CardTitle></CardHeader>
              <CardContent>
                {data.monthlyEarnings.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No history yet.</p>
                ) : (
                  <RevenueBarChart data={data.monthlyEarnings.map((m) => ({ label: m.month, total: m.partnerEarnings }))} color="#6366F1" />
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
