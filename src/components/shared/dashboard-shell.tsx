"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FiMenu, FiLogOut, FiZap } from "react-icons/fi";
import { toast } from "sonner";
import { NAV_CONFIG, ROLE_LABEL } from "./nav-config";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/models/User";

interface DashboardShellProps {
  role: UserRole;
  name: string;
  shopName?: string;
  children: React.ReactNode;
}

function NavLinks({ role, onNavigate }: { role: UserRole; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV_CONFIG[role].map((item) => {
        const active = pathname?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-gradient-primary text-white shadow-glow"
                : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({ role, name, shopName, children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Logged out successfully.");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-card/60 backdrop-blur-xl">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-primary shadow-glow">
            <FiZap className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{shopName ?? "Cafe Dashboard"}</p>
            <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]} panel</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-2 scrollbar-thin">
          <NavLinks role={role} />
        </div>
        <div className="border-t border-border p-3">
          <Button variant="ghost" className="w-full justify-start gap-3" onClick={handleLogout}>
            <FiLogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      </aside>

      <div className="flex-1 md:ml-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur-xl md:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <FiMenu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="flex flex-col">
                <div className="mb-6 flex items-center gap-2 px-1 pt-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-primary shadow-glow">
                    <FiZap className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{shopName ?? "Cafe Dashboard"}</p>
                    <p className="text-xs text-muted-foreground">{ROLE_LABEL[role]} panel</p>
                  </div>
                </div>
                <NavLinks role={role} onNavigate={() => setMobileOpen(false)} />
                <div className="mt-auto pt-4">
                  <Button variant="ghost" className="w-full justify-start gap-3" onClick={handleLogout}>
                    <FiLogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <p className="text-sm font-medium md:hidden">{ROLE_LABEL[role]} panel</p>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="default" className="hidden sm:inline-flex">
              {ROLE_LABEL[role]}
            </Badge>
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{name}</p>
            </div>
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="p-4 md:p-6"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
