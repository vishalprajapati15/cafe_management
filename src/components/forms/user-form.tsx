"use client";

import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { FiLoader } from "react-icons/fi";

import {
  createUserSchema,
  type CreateUserInput,
} from "@/lib/validations/user";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

export function UserForm({
  onSuccess,
}: {
  onSuccess: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      role: "worker",
    },
  });

  async function onSubmit(data: CreateUserInput) {
    setSubmitting(true);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Something went wrong.");
        return;
      }

      toast.success("User created.");

      onSuccess();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="name">
          Full name
        </Label>

        <Input
          id="name"
          {...register("name")}
        />

        {errors.name && (
          <p className="text-xs text-danger">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="username">
          Username (unique login ID)
        </Label>

        <Input
          id="username"
          placeholder="e.g. max_nehru_vihar_01"
          autoComplete="off"
          {...register("username")}
        />

        {errors.username && (
          <p className="text-xs text-danger">
            {errors.username.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="mobile">
            Mobile number
          </Label>

          <Input
            id="mobile"
            {...register("mobile")}
          />

          {errors.mobile && (
            <p className="text-xs text-danger">
              {errors.mobile.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">
            Email
          </Label>

          <Input
            id="email"
            type="email"
            {...register("email")}
          />

          {errors.email && (
            <p className="text-xs text-danger">
              {errors.email.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">
          Address (optional)
        </Label>

        <Input
          id="address"
          {...register("address")}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="password">
            Password
          </Label>

          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              {...register("password")}
              className="pr-10"
            />

            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <FaEyeSlash size={18} />
              ) : (
                <FaEye size={18} />
              )}
            </button>
          </div>

          {errors.password && (
            <p className="text-xs text-danger">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>
            Role
          </Label>

          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="partner">
                    Partner
                  </SelectItem>

                  <SelectItem value="worker">
                    Worker
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={submitting}
      >
        {submitting && (
          <FiLoader className="h-4 w-4 animate-spin" />
        )}

        Create user
      </Button>
    </form>
  );
}