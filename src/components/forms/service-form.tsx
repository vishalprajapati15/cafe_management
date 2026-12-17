"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiLoader } from "react-icons/fi";
import { serviceSchema, type ServiceInput } from "@/lib/validations/service";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import type { ServiceRow } from "@/types";

interface ServiceFormProps {
  initial?: ServiceRow;
  onSuccess: () => void;
}

export function ServiceForm({ initial, onSuccess }: ServiceFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<
    z.input<typeof serviceSchema>,
    unknown,
    z.output<typeof serviceSchema>
  >({
    resolver: zodResolver(serviceSchema),
    defaultValues: initial
      ? {
        serviceName: initial.serviceName,
        serviceType: initial.serviceType,
        partnerSharePercentage: initial.partnerSharePercentage,
        description: initial.description ?? "",
        allowedPaymentMethods: initial.allowedPaymentMethods?.length
          ? initial.allowedPaymentMethods
          : ["cash", "upi"],
        isActive: initial.isActive,
      }
      : {
        serviceName: "",
        serviceType: "non-shared",
        partnerSharePercentage: 50,
        allowedPaymentMethods: ["cash", "upi"],
        isActive: true,
      },
  });

  const serviceType = watch("serviceType");
  const allowedPaymentMethods = watch("allowedPaymentMethods") ?? [];

  function togglePaymentMethod(method: "cash" | "upi", checked: boolean) {
    const next = checked
      ? [...allowedPaymentMethods, method]
      : allowedPaymentMethods.filter((item) => item !== method);
    setValue("allowedPaymentMethods", next, { shouldValidate: true });
  }

  async function onSubmit(data: z.output<typeof serviceSchema>) {
    setSubmitting(true);
    try {
      const url = initial ? `/api/services/${initial._id}` : "/api/services";
      const method = initial ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Something went wrong.");
        return;
      }
      toast.success(initial ? "Service updated." : "Service created.");
      onSuccess();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="serviceName">Service name</Label>
        <Input id="serviceName" placeholder="e.g. UPSC Form" {...register("serviceName")} />
        {errors.serviceName && <p className="text-xs text-danger">{errors.serviceName.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Service type</Label>
          <Controller
            control={control}
            name="serviceType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="shared">Shared</SelectItem>
                  <SelectItem value="non-shared">Non-Shared</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partnerSharePercentage">Partner share % {serviceType === "non-shared" && <span className="text-muted-foreground">(unused)</span>}</Label>
          <Input
            id="partnerSharePercentage"
            type="number"
            min={0}
            max={100}
            disabled={serviceType === "non-shared"}
            {...register("partnerSharePercentage")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Allowed payment methods</Label>
        <div className="flex flex-wrap gap-5 rounded-md border border-border p-3">
          {(["cash", "upi"] as const).map((method) => (
            <label key={method} className="flex cursor-pointer items-center gap-2 text-sm capitalize">
              <Checkbox checked={allowedPaymentMethods.includes(method)} onCheckedChange={(checked) => togglePaymentMethod(method, checked === true)} />
              {method}
            </label>
          ))}
        </div>
        {errors.allowedPaymentMethods && <p className="text-xs text-danger">{errors.allowedPaymentMethods.message}</p>}
        <p className="text-xs text-muted-foreground">Users can select only the payment methods enabled here.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea id="description" placeholder="Short notes about this service" {...register("description")} />
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
        {initial ? "Save changes" : "Create service"}
      </Button>
    </form>
  );
}
