import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return "₦" + amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonth(yyyyMm: string): string {
  if (!yyyyMm) return "";
  const [year, month] = yyyyMm.split("-");
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleString(undefined, { month: "long", year: "numeric" });
}
