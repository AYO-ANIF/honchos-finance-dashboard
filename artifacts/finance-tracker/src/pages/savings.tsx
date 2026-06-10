import { useState } from "react";
import {
  useListSavings,
  useCreateSavings,
  useDeleteSavings,
  getListSavingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Trash2, PlusCircle, TrendingUp, Percent } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export const INVESTMENT_TYPES = [
  {
    value: "piggyVest",
    label: "Piggy Vest",
    description: "12% annual return",
    color: "text-teal-600",
    bg: "bg-teal-500/10",
    border: "border-teal-500/30",
    accent: "#0d9488",
  },
  {
    value: "stocks",
    label: "Stocks",
    description: "Equity stock market",
    color: "text-blue-600",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
    accent: "#2563eb",
  },
  {
    value: "moneyMarketFund",
    label: "Money Market Fund",
    description: "Money market mutual fund",
    color: "text-violet-600",
    bg: "bg-violet-500/10",
    border: "border-violet-500/30",
    accent: "#7c3aed",
  },
  {
    value: "treasuryBills",
    label: "Treasury Bills",
    description: "Government T-bills",
    color: "text-amber-600",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    accent: "#d97706",
  },
  {
    value: "equityMutualFund",
    label: "Equity Mutual Fund",
    description: "Equity market mutual fund",
    color: "text-rose-600",
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    accent: "#e11d48",
  },
  {
    value: "dollarMutualFund",
    label: "Dollar Mutual Fund",
    description: "USD-denominated mutual fund",
    color: "text-green-600",
    bg: "bg-green-500/10",
    border: "border-green-500/30",
    accent: "#16a34a",
  },
];

function getInvestmentType(value: string) {
  return INVESTMENT_TYPES.find((t) => t.value === value) ?? {
    value,
    label: value,
    description: "",
    color: "text-muted-foreground",
    bg: "bg-muted/30",
    border: "border-border",
    accent: "#888",
  };
}

export default function Savings() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: savingsEntries, isLoading } = useListSavings({
    month,
    investmentType: typeFilter !== "all" ? typeFilter : undefined,
  });

  const createMutation = useCreateSavings({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSavingsQueryKey() });
        toast({ title: "Savings entry added", description: "Your savings have been recorded." });
        setNewEntry({
          date: format(new Date(), "yyyy-MM-dd"),
          amount: "",
          investmentType: "piggyVest",
          description: "",
          notes: "",
        });
      },
    },
  });

  const deleteMutation = useDeleteSavings({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSavingsQueryKey() });
        toast({ title: "Savings entry deleted" });
      },
    },
  });

  const [newEntry, setNewEntry] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "",
    investmentType: "piggyVest",
    description: "",
    notes: "",
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntry.amount || !newEntry.investmentType || !newEntry.date) return;
    createMutation.mutate({
      data: {
        date: newEntry.date,
        amount: Number(newEntry.amount),
        investmentType: newEntry.investmentType,
        description: newEntry.description,
        notes: newEntry.notes || undefined,
      },
    });
  };

  const totalSaved = (savingsEntries ?? []).reduce((s, e) => s + e.amount, 0);

  // Breakdown by type
  const byType = INVESTMENT_TYPES.map((t) => {
    const entries = (savingsEntries ?? []).filter((e) => e.investmentType === t.value);
    return { ...t, total: entries.reduce((s, e) => s + e.amount, 0), count: entries.length };
  }).filter((t) => t.total > 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-teal-600" />
            Savings
          </h1>
          <p className="text-muted-foreground">Track where your savings are invested</p>
        </div>
        <Input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="w-full sm:w-[160px]"
        />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {INVESTMENT_TYPES.map((t) => {
          const total = (savingsEntries ?? [])
            .filter((e) => e.investmentType === t.value)
            .reduce((s, e) => s + e.amount, 0);
          return (
            <Card key={t.value} className={`shadow-sm border ${total > 0 ? "border-l-4" : "opacity-50"}`}
              style={total > 0 ? { borderLeftColor: t.accent } : {}}>
              <CardContent className="p-3">
                <p className={`text-xs font-medium ${t.color} mb-1 truncate`}>{t.label}</p>
                <p className="text-sm font-bold tabular-nums">{formatCurrency(total)}</p>
                {t.value === "piggyVest" && total > 0 && (
                  <p className="text-xs text-muted-foreground flex items-center gap-0.5 mt-0.5">
                    <Percent className="h-2.5 w-2.5" /> 12% p.a.
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Total */}
      {totalSaved > 0 && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-teal-500/10 border border-teal-500/20">
          <span className="text-sm font-medium text-teal-700">Total saved this period</span>
          <span className="text-lg font-bold text-teal-700">{formatCurrency(totalSaved)}</span>
        </div>
      )}

      {/* Add form */}
      <Card className="border-teal-500/20 bg-teal-500/5 shadow-sm">
        <CardContent className="p-6">
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 w-full">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Date</label>
                <Input
                  type="date"
                  value={newEntry.date}
                  onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Amount (₦)</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={newEntry.amount}
                  onChange={(e) => setNewEntry({ ...newEntry, amount: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Invested in</label>
                <Select
                  value={newEntry.investmentType}
                  onValueChange={(val) => setNewEntry({ ...newEntry, investmentType: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INVESTMENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        <span className={`font-medium ${t.color}`}>{t.label}</span>
                        <span className="text-xs text-muted-foreground ml-1">— {t.description}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Description</label>
                <Input
                  placeholder="e.g. Monthly top-up"
                  value={newEntry.description}
                  onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Notes</label>
                <Input
                  placeholder="Optional"
                  value={newEntry.notes}
                  onChange={(e) => setNewEntry({ ...newEntry, notes: e.target.value })}
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full sm:w-auto h-10 mt-auto bg-teal-600 hover:bg-teal-700 text-white"
            >
              {createMutation.isPending ? "Saving..." : (
                <>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Save
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1 p-1 bg-muted rounded-lg w-fit">
        <button
          onClick={() => setTypeFilter("all")}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            typeFilter === "all" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          All
        </button>
        {INVESTMENT_TYPES.map((t) => (
          <button
            key={t.value}
            onClick={() => setTypeFilter(t.value)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              typeFilter === t.value ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : savingsEntries && savingsEntries.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Invested In</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Notes</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {savingsEntries.map((entry) => {
                const itype = getInvestmentType(entry.investmentType);
                return (
                  <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">{format(new Date(entry.date), "MMM d, yyyy")}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge variant="outline" className={`font-normal ${itype.border} ${itype.color} ${itype.bg}`}>
                        {itype.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{entry.description}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{entry.notes ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                      {formatCurrency(entry.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          if (confirm("Delete this savings entry?")) {
                            deleteMutation.mutate({ id: entry.id });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-muted/20 border-t font-semibold">
              <tr>
                <td colSpan={4} className="px-4 py-3 text-right">Total:</td>
                <td className="px-4 py-3 text-right">{formatCurrency(totalSaved)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <TrendingUp className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">No savings recorded</h3>
            <p className="text-muted-foreground">Log where you've put your savings above.</p>
          </div>
        )}
      </div>

      {/* Breakdown card */}
      {byType.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Savings Breakdown by Vehicle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {byType.map((t) => (
              <div key={t.value} className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: t.accent }} />
                <span className={`text-sm font-medium flex-1 ${t.color}`}>{t.label}</span>
                <span className="text-xs text-muted-foreground">{t.count} {t.count === 1 ? "entry" : "entries"}</span>
                <span className="text-sm font-bold tabular-nums">{formatCurrency(t.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
