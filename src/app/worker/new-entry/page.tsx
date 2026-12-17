"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EntryForm } from "@/components/forms/entry-form";

export default function WorkerNewEntryPage() {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-xl font-semibold">New entry</h1>
        <p className="text-sm text-muted-foreground">100% of the amount goes to the shop owner&apos;s collection.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Entry details</CardTitle>
          <CardDescription>Pick a service, add an optional form name, and enter the amount.</CardDescription>
        </CardHeader>
        <CardContent>
          <EntryForm onCreated={() => router.push("/worker/entries")} />
        </CardContent>
      </Card>
    </div>
  );
}
