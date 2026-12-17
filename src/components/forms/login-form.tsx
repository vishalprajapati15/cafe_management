"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { FiUser, FiLock, FiLoader } from "react-icons/fi";

import {
  loginSchema,
  type LoginInput,
} from "@/lib/validations/auth";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export function LoginForm() {
  const router = useRouter();

  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginInput) {
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Login failed.");
        return;
      }

      toast.success(`Welcome back, ${json.user.name}!`);

      router.push(`/${json.user.role}/dashboard`);

      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-2">
      <CardHeader>
        <CardTitle className="text-2xl">
          Welcome back
        </CardTitle>

        <CardDescription>
          Admin: use your mobile number.
          Partner or worker: use your username.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="identifier">
              Mobile number / Username
            </Label>

            <div className="relative">
              <FiUser className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="identifier"
                placeholder="Admin mobile or your username"
                className="pl-9"
                autoComplete="username"
                {...register("identifier")}
              />
            </div>

            {errors.identifier && (
              <p className="text-xs text-danger">
                {errors.identifier.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">
              Password
            </Label>

            <div className="relative">
              <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                className="pl-9"
                autoComplete="current-password"
                {...register("password")}
              />
            </div>

            {errors.password && (
              <p className="text-xs text-danger">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                toast.info(
                  "If your role is Partner or Worker, Please contact your shop owner to reset your password. else  contact: 9220985443"
                )
              }
              className="text-xs text-muted-foreground hover:text-primary"
            >
              Forgot password?
            </button>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={submitting}
          >
            {submitting && (
              <FiLoader className="h-4 w-4 animate-spin" />
            )}

            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          First time setting up your shop?{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            Register as admin
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}