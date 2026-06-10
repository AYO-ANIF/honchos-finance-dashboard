import { useState } from "react";
import { 
  useListIncome, 
  useCreateIncome, 
  useDeleteIncome, 
  getListIncomeQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { INCOME_SOURCES } from "@/constants";
import { Trash2, PlusCircle, ArrowDownToLine } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Income() {
  const [month, setMonth] = useState(getCurrentMonth());
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: incomeEntries, isLoading } = useListIncome({ month });

  const createMutation = useCreateIncome({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListIncomeQueryKey() });
        toast({ title: "Income added", description: "Your income entry has been saved." });
        setNewEntry({ date: format(new Date(), "yyyy-MM-dd"), amount: "", source: "", description: "" });
      }
    }
  });

  const deleteMutation = useDeleteIncome({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListIncomeQueryKey() });
        toast({ title: "Income deleted" });
      }
    }
  });

  const [newEntry, setNewEntry] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "",
    source: "",
    description: ""
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntry.amount || !newEntry.source || !newEntry.date) return;
    
    createMutation.mutate({
      data: {
        date: newEntry.date,
        amount: Number(newEntry.amount),
        source: newEntry.source,
        description: newEntry.description
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <ArrowDownToLine className="h-8 w-8 text-primary" />
            Income
          </h1>
          <p className="text-muted-foreground">Track your earning streams</p>
        </div>
        <div className="w-full sm:w-auto">
          <Input 
            type="month" 
            value={month} 
            onChange={(e) => setMonth(e.target.value)} 
            className="w-full sm:w-[200px]"
          />
        </div>
      </div>

      <Card className="border-primary/20 bg-primary/5 shadow-sm">
        <CardContent className="p-6">
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-4 items-end sm:items-center">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full">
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
                <label className="text-xs font-medium text-muted-foreground">Amount</label>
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
                <label className="text-xs font-medium text-muted-foreground">Source</label>
                <Select value={newEntry.source} onValueChange={(val) => setNewEntry({...newEntry, source: val})} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    {INCOME_SOURCES.map(source => (
                      <SelectItem key={source} value={source}>{source}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Description</label>
                <Input 
                  placeholder="Optional note"
                  value={newEntry.description} 
                  onChange={(e) => setNewEntry({...newEntry, description: e.target.value})} 
                />
              </div>
            </div>
            <Button type="submit" disabled={createMutation.isPending} className="w-full sm:w-auto h-10 mt-auto">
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

      <div className="bg-card border rounded-xl overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : incomeEntries && incomeEntries.length > 0 ? (
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
                <th className="px-4 py-3 font-medium w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {incomeEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 whitespace-nowrap">{format(new Date(entry.date), "MMM d, yyyy")}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                      {entry.source}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground truncate max-w-[200px]">{entry.description}</td>
                  <td className="px-4 py-3 text-right font-medium text-primary whitespace-nowrap">
                    +{formatCurrency(entry.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        if (confirm("Are you sure you want to delete this entry?")) {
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
                <td colSpan={3} className="px-4 py-3 text-right">Total for Month:</td>
                <td className="px-4 py-3 text-right text-primary">
                  {formatCurrency(incomeEntries.reduce((sum, e) => sum + e.amount, 0))}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <ArrowDownToLine className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-1">No income entries yet</h3>
            <p className="text-muted-foreground">Add your first earning stream for this month using the form above.</p>
          </div>
        )}
      </div>
    </div>
  );
}
