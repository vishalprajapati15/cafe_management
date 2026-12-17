"use client";

import { useEffect, useState, useCallback } from "react";
import { FiPlus, FiEdit2, FiPower } from "react-icons/fi";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ServiceForm } from "@/components/forms/service-form";
import type { ServiceRow } from "@/types";

export default function OwnerServicesPage() {
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceRow | undefined>(undefined);

  const load = useCallback(() => {
    fetch("/api/services")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load services.");
        return j;
      })
      .then((j) => setServices(j.services ?? []))
      .catch((err) => {
        setServices([]);
        toast.error(err instanceof Error ? err.message : "Failed to load services.");
      });
  }, []);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(service: ServiceRow) {
    setEditing(service);
    setDialogOpen(true);
  }

  async function toggleActive(service: ServiceRow) {
    const res = await fetch(`/api/services/${service._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !service.isActive }),
    });
    if (res.ok) {
      toast.success(service.isActive ? "Service deactivated." : "Service activated.");
      load();
    } else {
      toast.error("Could not update service.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Service management</h1>
          <p className="text-sm text-muted-foreground">Define the services partners and workers can log entries against.</p>
        </div>
        <Button onClick={openCreate}><FiPlus className="h-4 w-4" />New service</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>All services</CardTitle></CardHeader>
        <CardContent>
          {!services ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : services.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No services yet. Create your first one.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Partner share</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((s) => (
                  <TableRow key={s._id}>
                    <TableCell>
                      <p className="font-medium">{s.serviceName}</p>
                      {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.serviceType === "shared" ? "success" : "secondary"}>{s.serviceType}</Badge>
                    </TableCell>
                    <TableCell>{s.serviceType === "shared" ? `${s.partnerSharePercentage}%` : "—"}</TableCell>
                    <TableCell>
                      <Badge variant={s.isActive ? "success" : "destructive"}>{s.isActive ? "Active" : "Inactive"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(s)}><FiEdit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => toggleActive(s)}><FiPower className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit service" : "New service"}</DialogTitle></DialogHeader>
          <ServiceForm
            initial={editing}
            onSuccess={() => { setDialogOpen(false); load(); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
