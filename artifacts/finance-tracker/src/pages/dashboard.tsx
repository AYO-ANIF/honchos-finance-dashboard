import { useState } from "react";
import { 
  useGetMonthlySummary, 
  useGetCategoryBreakdown,
  useGetMonthlyTrend,
} from "@workspace/api-client-react";
import { getCurrentMonth, formatCurrency, formatMonth } from "@/lib/utils";
import { 
  PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";

const CHART_COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))', '#8884d8', '#8dd1e1', '#ffc658'];

export default function Dashboard() {
  const [month, setMonth] = useState(getCurrentMonth());

  const { data: summary, isLoading: isLoadingSummary } = useGetMonthlySummary({ month });
  const { data: breakdown, isLoading: isLoadingBreakdown } = useGetCategoryBreakdown({ month });
  const { data: trend, isLoading: isLoadingTrend } = useGetMonthlyTrend();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Financial overview for {formatMonth(month)}</p>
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

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard 
          title="Total Income" 
          value={summary?.totalIncome} 
          isLoading={isLoadingSummary} 
          className="text-primary"
        />
        <StatCard 
          title="Total Expenses" 
          value={summary?.totalExpenses} 
          isLoading={isLoadingSummary} 
        />
        <StatCard 
          title="Net Savings" 
          value={summary?.netSavings} 
          isLoading={isLoadingSummary} 
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>Income vs Expenses</CardTitle>
            <p className="text-sm text-muted-foreground">{formatMonth(month)} breakdown</p>
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? (
              <Skeleton className="h-[300px] w-full" />
            ) : summary && (summary.totalIncome > 0 || summary.totalExpenses > 0) ? (() => {
              const pieData = [
                { name: "Income", value: summary.totalIncome },
                { name: "Expenses", value: summary.totalExpenses },
              ];
              const SLICE_COLORS = ['#0d9488', '#f43f5e'];
              const total = pieData[0].value + pieData[1].value;
              const incomeAngle = (pieData[0].value / total) * 360;
              const gap = 4;
              const r = 115; const ri = 75; const cx = 130; const cy = 130;
              const toRad = (deg: number) => (deg * Math.PI) / 180;
              const arc = (startDeg: number, endDeg: number, color: string) => {
                const s = toRad(startDeg - 90);
                const e = toRad(endDeg - 90);
                const x1 = cx + r * Math.cos(s); const y1 = cy + r * Math.sin(s);
                const x2 = cx + r * Math.cos(e); const y2 = cy + r * Math.sin(e);
                const x3 = cx + ri * Math.cos(e); const y3 = cy + ri * Math.sin(e);
                const x4 = cx + ri * Math.cos(s); const y4 = cy + ri * Math.sin(s);
                const large = endDeg - startDeg > 180 ? 1 : 0;
                return <path key={color} d={`M${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} L${x3},${y3} A${ri},${ri} 0 ${large},0 ${x4},${y4} Z`} fill={color} />;
              };
              return (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-10 py-4">
                  <div style={{ flexShrink: 0 }}>
                    <svg width={260} height={260} viewBox="0 0 260 260">
                      {arc(gap / 2, incomeAngle - gap / 2, SLICE_COLORS[0])}
                      {arc(incomeAngle + gap / 2, 360 - gap / 2, SLICE_COLORS[1])}
                      <text x={cx} y={cy - 10} textAnchor="middle" fill="currentColor" fontSize={12} className="fill-muted-foreground">Savings Rate</text>
                      <text x={cx} y={cy + 14} textAnchor="middle" fontWeight="bold" fontSize={20}
                        fill={summary.savingsRate >= 0 ? '#0d9488' : '#f43f5e'}>
                        {summary.savingsRate}%
                      </text>
                    </svg>
                  </div>
                  <div className="flex flex-col gap-3 min-w-[200px]">
                    {pieData.map((entry, i) => {
                      const pct = summary.totalIncome > 0
                        ? Math.round((entry.value / (summary.totalIncome + summary.totalExpenses)) * 100)
                        : 0;
                      return (
                        <div key={entry.name} className="flex items-center gap-3">
                          <div className="h-3.5 w-3.5 rounded-full flex-shrink-0" style={{ backgroundColor: SLICE_COLORS[i] }} />
                          <div className="flex-1">
                            <div className="flex items-center justify-between gap-6">
                              <span className="text-sm font-medium">{entry.name}</span>
                              <span className="text-sm text-muted-foreground">{pct}%</span>
                            </div>
                            <div className="text-base font-bold tabular-nums">{formatCurrency(entry.value)}</div>
                          </div>
                        </div>
                      );
                    })}
                    <div className="mt-2 pt-3 border-t flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Net savings</span>
                      <span className={`text-sm font-bold ${summary.netSavings >= 0 ? 'text-teal-600' : 'text-rose-500'}`}>
                        {formatCurrency(summary.netSavings)} ({summary.savingsRate}%)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })() : (
              <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground bg-muted/20 rounded-md">
                No data logged for {formatMonth(month)}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingBreakdown ? (
              <Skeleton className="h-[300px] w-full" />
            ) : breakdown && breakdown.length > 0 ? (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown}
                      dataKey="total"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                    >
                      {breakdown.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground bg-muted/20 rounded-md">
                No expenses logged this month
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2">
          <CardHeader>
            <CardTitle>12-Month Trend</CardTitle>
            <p className="text-sm text-muted-foreground">Income vs expenses month by month</p>
          </CardHeader>
          <CardContent>
            {isLoadingTrend ? (
              <Skeleton className="h-[260px] w-full" />
            ) : trend && trend.some(t => t.income > 0 || t.expenses > 0) ? (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={trend.map(t => ({
                      ...t,
                      label: t.month.slice(2).replace("-", "/"),
                    }))}
                    margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
                    barCategoryGap="30%"
                    barGap={3}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis
                      tickFormatter={(v) => `₦${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`}
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={52}
                    />
                    <Tooltip
                      formatter={(value: number, name: string) => [formatCurrency(value), name === "income" ? "Income" : "Expenses"]}
                      labelFormatter={(label) => `Month: ${label}`}
                      cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }}
                    />
                    <Legend formatter={(value) => value === "income" ? "Income" : "Expenses"} />
                    <Bar dataKey="income" fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground bg-muted/20 rounded-md text-sm">
                No trend data yet — log income and expenses across multiple months to see patterns here.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary && summary.totalSupplementary > 0 && (
                <div className="p-4 rounded-lg bg-secondary/30 border border-secondary text-sm">
                  <span className="font-semibold text-secondary-foreground block mb-1">Supplementary Spending Detected</span>
                  You logged {formatCurrency(summary.totalSupplementary)} in one-off spending this month outside your normal budget.
                </div>
              )}
              {summary && summary.savingsRate > 0 && summary.savingsRate >= 20 ? (
                <div className="p-4 rounded-lg bg-chart-1/10 border border-chart-1/20 text-sm">
                  <span className="font-semibold text-chart-1 block mb-1">Great Saving Habit</span>
                  Your savings rate is strong at {summary.savingsRate}%. Keep up the good work!
                </div>
              ) : null}
              {summary && summary.totalExpenses === 0 && summary.totalIncome === 0 ? (
                <div className="p-4 rounded-lg border text-sm text-muted-foreground text-center">
                  Start logging your income and expenses to see insights here.
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, isLoading, className, format = "currency" }: { title: string, value?: number, isLoading?: boolean, className?: string, format?: "currency" | "percent" }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <div className={`text-2xl font-bold ${className || ''}`}>
            {value === undefined 
              ? "-" 
              : format === "percent" 
                ? `${value}%` 
                : formatCurrency(value)}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
