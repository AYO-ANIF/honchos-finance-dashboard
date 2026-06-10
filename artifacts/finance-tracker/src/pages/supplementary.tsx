import { useState } from "react";
import { 
  useListSupplementary, 
  useCreateSupplementary, 
  useDeleteSupplementary, 
  getListSupplementaryQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SUPPLEMENTARY_FUNDED_BY } from "@/constants";
import { Trash2, PlusCircle, PiggyBank, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

export default function Supplementary() {
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: suppEntries, isLoading } = useListSupplementary({ year });

  const createMutation = useCreateSupplementary({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSupplementaryQueryKey() });
        toast({ title: "Entry added", description: "Your supplementary spending has been saved." });
        setNewEntry({ date: format(new Date(), "yyyy-MM-dd"), amount: "", description: "", fundedBy: "", notes: "" });
      }
    }
  });

  const deleteMutation = useDeleteSupplementary({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSupplementaryQueryKey() });
        toast({ title: "Entry deleted" });
      }
    }
  });

  const [newEntry, setNewEntry] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    amount: "",
    description: "",
    fundedBy: "",
    notes: ""
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntry.amount || !newEntry.description || !newEntry.fundedBy || !newEntry.date) return;
    
    createMutation.mutate({
      data: {
        date: newEntry.date,
        amount: Number(newEntry.amount),
        description: newEntry.description,
        fundedBy: newEntry.fundedBy,
        notes: newEntry.notes || undefined
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <PiggyBank className="h-8 w-8 text-chart-4" />
            Supplementary Spending
          </h1>
          <p className="text-muted-foreground">Big, one-off purchases outside your regular budget</p>
        </div>
        <div className="w-full sm:w-[120px]">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger>
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {[0, 1, 2, 3, 4].map((offset) => {
                const y = (new Date().getFullYear() - offset).toString();
                return <SelectItem key={y} value={y}>{y}</SelectItem>;
              })}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-chart-4/10 border border-chart-4/20 text-foreground p-4 rounded-xl flex items-start gap-3">
        <Info className="h-5 w-5 text-chart-4 mt-0.5 shrink-0" />
        <div className="text-sm">
          <p><strong>What goes here?</strong> These are large, planned (or unplanned) expenses that you don't want skewing your normal monthly budget. Examples: A vacation, buying a new car, a home renovation, or an emergency medical bill.</p>
          <p className="mt-1 text-muted-foreground">These items are tracked separately and funded by specific sources like your savings or an annual bonus.</p>
        </div>
      </div>

      <Card className="border-chart-4/20 bg-chart-4/5 shadow-sm">
        <CardContent className="p-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                <label className="text-xs font-medium text-muted-foreground">Short Description</label>
                <Input 
                  placeholder="e.g. Vacation to Japan"
                  value={newEntry.description} 
                  onChange={(e) => setNewEntry({...newEntry, description: e.target.value})} 
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Funded By</label>
                <Select value={newEntry.fundedBy} onValueChange={(val) => setNewEntry({...newEntry, fundedBy: val})} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select source" />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPLEMENTARY_FUNDED_BY.map(src => (
                      <SelectItem key={src} value={src}>{src}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Additional Notes (Optional)</label>
              <Textarea 
                placeholder="Add context about this purchase..."
                value={newEntry.notes} 
                onChange={(e) => setNewEntry({...newEntry, notes: e.target.value})} 
                className="resize-none h-20"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={createMutation.isPending} className="bg-chart-4 hover:bg-chart-4/90 text-white w-full sm:w-auto">
                {createMutation.isPending ? "Adding..." : (
                  <>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Record Expense
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <>
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </>
        ) : suppEntries && suppEntries.length > 0 ? (
          suppEntries.map((entry) => (
            <Card key={entry.id} className="overflow-hidden group">
              <CardHeader className="pb-3 border-b bg-muted/20">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{entry.description}</CardTitle>
                    <CardDescription className="mt-1">{format(new Date(entry.date), "MMMM d, yyyy")}</CardDescription>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this entry?")) {
                        deleteMutation.mutate({ id: entry.id });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="text-2xl font-bold mb-4">{formatCurrency(entry.amount)}</div>
                
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Funded by</span>
                    <span className="font-medium text-chart-4 bg-chart-4/10 px-2 py-0.5 rounded-full">{entry.fundedBy}</span>
                  </div>
                  {entry.notes && (
                    <div>
                      <span className="text-muted-foreground block mb-1">Notes</span>
                      <p className="text-foreground bg-muted/30 p-2 rounded text-xs leading-relaxed">{entry.notes}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-16 text-center bg-card border rounded-xl shadow-sm">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <PiggyBank className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-1">No supplementary spending in {year}</h3>
            <p className="text-muted-foreground">Any big, irregular expenses will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
