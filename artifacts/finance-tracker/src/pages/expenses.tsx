import { useState } from "react";
import { 
  useListExpenses, 
  useCreateExpense, 
  useDeleteExpense, 
  getListExpensesQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EXPENSE_CATEGORIES } from "@/constants";
import { Trash2, PlusCircle, ArrowUpFromLine, Filter, Lock, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const EXPENSE_TYPE_TABS = [
  { value: "all", label: "All" },
  { value: "fixed", label: "Fixed", icon: Lock },
  { value: "variable", label: "Variable", icon: Zap },
];

export default function Expenses() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [typeTab, setTypeTab] = useState<string>("all");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: expenseEntries, isLoading } = useListExpenses({
    month,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    expenseType: typeTab !== "all" ? typeTab : undefined,
  });

  const createMutation = useCreateExpense({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
        toast({ title: "Expense added", description: "Your expense has been saved." });
        setNewEntry({ date: format(new Date(), "yyyy-MM-dd"), amount: "", category: "", description: "", expenseType: "variable" });
      }
    }
  });

  const deleteMutation = useDeleteExpense({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListExpensesQueryKey() });
        toast({ title: "Expense deleted" });
      }
    }
  });

  const [newEntry, setNewEntry] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "",
    category: "",
    description: "",
    expenseType: "variable",
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntry.amount || !newEntry.category || !newEntry.date) return;
    
    createMutation.mutate({
      data: {
        date: newEntry.date,
        amount: Number(newEntry.amount),
        category: newEntry.category,
        description: newEntry.description,
        expenseType: newEntry.expenseType,
      }
    });
  };

  const totalFixed = (expenseEntries ?? []).filter(e => e.expenseType === "fixed").reduce((s, e) => s + e.amount, 0);
  const totalVariable = (expenseEntries ?? []).filter(e => e.expenseType === "variable").reduce((s, e) => s + e.amount, 0);
  const totalAll = (expenseEntries ?? []).reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <ArrowUpFromLine className="h-8 w-8 text-chart-2" />
            Expenses
          </h1>
          <p className="text-muted-foreground">Track your fixed and variable spending</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <Filter className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[160px] pl-9">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {EXPENSE_CATEGORIES.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Input 
            type="month" 
            value={month} 
            onChange={(e) => setMonth(e.target.value)} 
            className="w-full sm:w-[160px]"
          />
        </div>
      </div>

      {/* Type summary cards */}
      {!isLoading && expenseEntries && expenseEntries.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground mb-1">All Expenses</p>
            <p className="text-xl font-bold">{formatCurrency(totalAll)}</p>
          </div>
          <div className="rounded-xl border bg-card p-4 shadow-sm border-l-4 border-l-amber-500">
            <div className="flex items-center gap-1.5 mb-1">
              <Lock className="h-3 w-3 text-amber-600" />
              <p className="text-xs text-muted-foreground">Fixed</p>
            </div>
            <p className="text-xl font-bold text-amber-600">{formatCurrency(totalFixed)}</p>
          </div>
          <div className="rounded-xl border bg-card p-4 shadow-sm border-l-4 border-l-blue-500">
            <div className="flex items-center gap-1.5 mb-1">
              <Zap className="h-3 w-3 text-blue-600" />
              <p className="text-xs text-muted-foreground">Variable</p>
            </div>
            <p className="text-xl font-bold text-blue-600">{formatCurrency(totalVariable)}</p>
          </div>
        </div>
      )}

      {/* Add form */}
      <Card className="border-chart-2/20 bg-chart-2/5 shadow-sm">
        <CardContent className="p-6">
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-4 items-end sm:items-center">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 w-full">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Date</label>
                <Input 
                  type="date" 
                  value={newEntry.date} 
                  onChange={(e) => setNewEntry({...newEntry, date: e.target.value})} 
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
                  onChange={(e) => setNewEntry({...newEntry, amount: e.target.value})} 
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Category</label>
                <Select value={newEntry.category} onValueChange={(val) => setNewEntry({...newEntry, category: val})} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Type</label>
                <Select value={newEntry.expenseType} onValueChange={(val) => setNewEntry({...newEntry, expenseType: val})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fixed">
                      <span className="flex items-center gap-2"><Lock className="h-3 w-3 text-amber-600" /> Fixed</span>
                    </SelectItem>
                    <SelectItem value="variable">
                      <span className="flex items-center gap-2"><Zap className="h-3 w-3 text-blue-600" /> Variable</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Description</label>
                <Input 
                  placeholder="Where/what?"
                  value={newEntry.description} 
                  onChange={(e) => setNewEntry({...newEntry, description: e.target.value})} 
                />
              </div>
            </div>
            <Button type="submit" disabled={createMutation.isPending} className="w-full sm:w-auto h-10 mt-auto bg-chart-2 hover:bg-chart-2/90 text-white">
              {createMutation.isPending ? "Adding..." : (
                <>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit">
        {EXPENSE_TYPE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              onClick={() => setTypeTab(tab.value)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                typeTab === tab.value
                  ? "bg-background shadow-sm text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : expenseEntries && expenseEntries.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {expenseEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">{format(new Date(entry.date), "MMM d, yyyy")}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {entry.expenseType === "fixed" ? (
                      <Badge variant="outline" className="font-normal border-amber-500/30 text-amber-600 bg-amber-500/10 gap-1">
                        <Lock className="h-3 w-3" /> Fixed
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="font-normal border-blue-500/30 text-blue-600 bg-blue-500/10 gap-1">
                        <Zap className="h-3 w-3" /> Variable
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Badge variant="outline" className="font-normal border-chart-2/30 text-chart-2 bg-chart-2/10">
                      {entry.category}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground truncate max-w-[200px]">{entry.description}</td>
                  <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                    {formatCurrency(entry.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        if (confirm("Are you sure you want to delete this expense?")) {
                          deleteMutation.mutate({ id: entry.id });
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-muted/20 border-t font-semibold">
              <tr>
                <td colSpan={4} className="px-4 py-3 text-right">Total:</td>
                <td className="px-4 py-3 text-right">
                  {formatCurrency(expenseEntries.reduce((sum, e) => sum + e.amount, 0))}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <ArrowUpFromLine className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-1">No expenses found</h3>
            <p className="text-muted-foreground">Add your first expense or change the filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}
