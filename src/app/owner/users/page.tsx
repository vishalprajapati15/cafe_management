"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { FiPlus, FiEdit2, FiKey, FiPower, FiEye } from "react-icons/fi";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { UserForm } from "@/components/forms/user-form";
import { EditUserForm } from "@/components/forms/edit-user-form";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import type { UserRow } from "@/types";

type DialogMode = "create" | "edit" | "reset" | null;

export default function OwnerUsersPage() {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [tab, setTab] = useState("all");
  const [mode, setMode] = useState<DialogMode>(null);
  const [active, setActive] = useState<UserRow | undefined>(undefined);

  const load = useCallback(() => {
    fetch("/api/users")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load users.");
        return j;
      })
      .then((j) => setUsers(j.users ?? []))
      .catch((err) => {
        setUsers([]);
        toast.error(err instanceof Error ? err.message : "Failed to load users.");
      });
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleActive(user: UserRow) {
    const res = await fetch(`/api/users/${user._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    if (res.ok) {
      toast.success(user.isActive ? "User deactivated." : "User activated.");
      load();
    } else {
      toast.error("Could not update user.");
    }
  }

  const filtered = (users ?? []).filter((u) => tab === "all" || u.role === tab);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">User management</h1>
          <p className="text-sm text-muted-foreground">Create and manage partner &amp; worker accounts.</p>
        </div>
        <Button onClick={() => { setActive(undefined); setMode("create"); }}><FiPlus className="h-4 w-4" />New user</Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="partner">Partners</TabsTrigger>
          <TabsTrigger value="worker">Workers</TabsTrigger>
        </TabsList>
        <TabsContent value={tab}>
          <Card>
            <CardHeader><CardTitle>Team members</CardTitle></CardHeader>
            <CardContent>
              {!users ? (
                <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
              ) : filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No users here yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Username</TableHead>
                        <TableHead>MobNo</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Today Collection</TableHead>
                        <TableHead className="text-right">This Month Collection</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((u) => (
                        <TableRow key={u._id}>
                          <TableCell>
                            <p className="font-medium">{u.name}</p>
                            <p className="text-xs text-muted-foreground">{u.email}</p>
                          </TableCell>
                          <TableCell>{u.username || "—"}</TableCell>
                          <TableCell>{u.mobile}</TableCell>
                          <TableCell><Badge variant="outline" className="capitalize">{u.role}</Badge></TableCell>
                          <TableCell><Badge variant={u.isActive ? "success" : "destructive"}>{u.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                          <TableCell className="text-right font-medium">{paiseToRupeesDisplay(u.todayCollection ?? 0)}</TableCell>
                          <TableCell className="text-right font-medium">{paiseToRupeesDisplay(u.thisMonthCollection ?? 0)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" asChild>
                              <Link href={`/owner/users/${u._id}`}><FiEye className="h-4 w-4" /></Link>
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => { setActive(u); setMode("edit"); }}><FiEdit2 className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => { setActive(u); setMode("reset"); }}><FiKey className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => toggleActive(u)}><FiPower className="h-4 w-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={mode === "create"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>New user</DialogTitle></DialogHeader>
          <UserForm onSuccess={() => { setMode(null); load(); }} />
        </DialogContent>
      </Dialog>

      <Dialog open={mode === "edit"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit user</DialogTitle></DialogHeader>
          {active && <EditUserForm user={active} onSuccess={() => { setMode(null); load(); }} />}
        </DialogContent>
      </Dialog>

      <Dialog open={mode === "reset"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset password</DialogTitle></DialogHeader>
          {active && <ResetPasswordForm userId={active._id} onSuccess={() => setMode(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
