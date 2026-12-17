import {
  FiGrid,
  FiLayers,
  FiUsers,
  FiList,
  FiBarChart2,
  FiPlusCircle,
  FiTrendingUp,
  FiTrendingDown,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import type { UserRole } from "@/models/User";

export interface NavItem {
  label: string;
  href: string;
  icon: IconType;
}

export const NAV_CONFIG: Record<UserRole, NavItem[]> = {
  owner: [
    { label: "Dashboard", href: "/owner/dashboard", icon: FiGrid },
    { label: "Services", href: "/owner/services", icon: FiLayers },
    { label: "Users", href: "/owner/users", icon: FiUsers },
    { label: "All Entries", href: "/owner/entries", icon: FiList },
    { label: "Expenses", href: "/owner/expenses", icon: FiTrendingDown },
    { label: "Reports", href: "/owner/reports", icon: FiBarChart2 },
  ],
  partner: [
    { label: "Dashboard", href: "/partner/dashboard", icon: FiGrid },
    { label: "New Entry", href: "/partner/new-entry", icon: FiPlusCircle },
    { label: "Today's Entries", href: "/partner/entries", icon: FiList },
    { label: "Expenses", href: "/partner/expenses", icon: FiTrendingDown },
    { label: "My Performance", href: "/partner/performance", icon: FiTrendingUp },
  ],
  worker: [
    { label: "Dashboard", href: "/worker/dashboard", icon: FiGrid },
    { label: "New Entry", href: "/worker/new-entry", icon: FiPlusCircle },
    { label: "Today's Entries", href: "/worker/entries", icon: FiList },
    { label: "Expenses", href: "/worker/expenses", icon: FiTrendingDown },
  ],
};

export const ROLE_LABEL: Record<UserRole, string> = {
  owner: "Owner",
  partner: "Partner",
  worker: "Worker",
};
