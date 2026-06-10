import { Router, type Request, type Response } from "express";
import { db, incomeTable, expensesTable, supplementaryTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import {
  GetMonthlySummaryQueryParams,
  GetCategoryBreakdownQueryParams,
  GetExpenseTypeBreakdownQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/summary/monthly", async (req: Request, res: Response): Promise<void> => {
  const parsed = GetMonthlySummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { month } = parsed.data;

  const [incomeResult] = await db
    .select({ total: sql<string>`coalesce(sum(${incomeTable.amount}), 0)` })
    .from(incomeTable)
    .where(sql`to_char(${incomeTable.date}, 'YYYY-MM') = ${month}`);

  const [expenseResult] = await db
    .select({ total: sql<string>`coalesce(sum(${expensesTable.amount}), 0)` })
    .from(expensesTable)
    .where(sql`to_char(${expensesTable.date}, 'YYYY-MM') = ${month}`);

  const [supplementaryResult] = await db
    .select({ total: sql<string>`coalesce(sum(${supplementaryTable.amount}), 0)` })
    .from(supplementaryTable)
    .where(sql`to_char(${supplementaryTable.date}, 'YYYY-MM') = ${month}`);

  const totalIncome = parseFloat(incomeResult?.total ?? "0");
  const totalExpenses = parseFloat(expenseResult?.total ?? "0");
  const totalSupplementary = parseFloat(supplementaryResult?.total ?? "0");
  const netSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  res.json({
    month,
    totalIncome,
    totalExpenses,
    totalSupplementary,
    netSavings,
    savingsRate: parseFloat(savingsRate.toFixed(1)),
  });
});

router.get("/summary/category-breakdown", async (req: Request, res: Response): Promise<void> => {
  const parsed = GetCategoryBreakdownQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { month } = parsed.data;

  const rows = await db
    .select({
      category: expensesTable.category,
      total: sql<string>`sum(${expensesTable.amount})`,
      count: sql<number>`count(*)`,
    })
    .from(expensesTable)
    .where(sql`to_char(${expensesTable.date}, 'YYYY-MM') = ${month}`)
    .groupBy(expensesTable.category)
    .orderBy(sql`sum(${expensesTable.amount}) DESC`);

  res.json(
    rows.map((r) => ({
      category: r.category,
      total: parseFloat(r.total),
      count: Number(r.count),
    }))
  );
});

router.get("/summary/expense-type-breakdown", async (req: Request, res: Response): Promise<void> => {
  const parsed = GetExpenseTypeBreakdownQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { month } = parsed.data;

  const rows = await db
    .select({
      category: expensesTable.category,
      expenseType: expensesTable.expenseType,
      total: sql<string>`sum(${expensesTable.amount})`,
      count: sql<number>`count(*)`,
    })
    .from(expensesTable)
    .where(sql`to_char(${expensesTable.date}, 'YYYY-MM') = ${month}`)
    .groupBy(expensesTable.category, expensesTable.expenseType)
    .orderBy(sql`sum(${expensesTable.amount}) DESC`);

  const fixed = rows
    .filter((r) => r.expenseType === "fixed")
    .map((r) => ({ category: r.category, total: parseFloat(r.total), count: Number(r.count) }));
  const variable = rows
    .filter((r) => r.expenseType === "variable")
    .map((r) => ({ category: r.category, total: parseFloat(r.total), count: Number(r.count) }));

  res.json({
    fixed,
    variable,
    fixedTotal: fixed.reduce((s, r) => s + r.total, 0),
    variableTotal: variable.reduce((s, r) => s + r.total, 0),
  });
});

router.get("/summary/monthly-trend", async (_req: Request, res: Response): Promise<void> => {
  const months: string[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push(m);
  }

  const monthList = months.map((m) => `'${m}'`).join(",");

  const incomeRows = await db
    .select({
      month: sql<string>`to_char(${incomeTable.date}, 'YYYY-MM')`,
      total: sql<string>`sum(${incomeTable.amount})`,
    })
    .from(incomeTable)
    .where(sql`to_char(${incomeTable.date}, 'YYYY-MM') = ANY(ARRAY[${sql.raw(monthList)}])`)
    .groupBy(sql`to_char(${incomeTable.date}, 'YYYY-MM')`);

  const expenseRows = await db
    .select({
      month: sql<string>`to_char(${expensesTable.date}, 'YYYY-MM')`,
      total: sql<string>`sum(${expensesTable.amount})`,
    })
    .from(expensesTable)
    .where(sql`to_char(${expensesTable.date}, 'YYYY-MM') = ANY(ARRAY[${sql.raw(monthList)}])`)
    .groupBy(sql`to_char(${expensesTable.date}, 'YYYY-MM')`);

  const suppRows = await db
    .select({
      month: sql<string>`to_char(${supplementaryTable.date}, 'YYYY-MM')`,
      total: sql<string>`sum(${supplementaryTable.amount})`,
    })
    .from(supplementaryTable)
    .where(sql`to_char(${supplementaryTable.date}, 'YYYY-MM') = ANY(ARRAY[${sql.raw(monthList)}])`)
    .groupBy(sql`to_char(${supplementaryTable.date}, 'YYYY-MM')`);

  const incomeMap: Record<string, number> = {};
  incomeRows.forEach((r) => { incomeMap[r.month] = parseFloat(r.total); });
  const expenseMap: Record<string, number> = {};
  expenseRows.forEach((r) => { expenseMap[r.month] = parseFloat(r.total); });
  const suppMap: Record<string, number> = {};
  suppRows.forEach((r) => { suppMap[r.month] = parseFloat(r.total); });

  res.json(
    months.map((m) => ({
      month: m,
      income: incomeMap[m] ?? 0,
      expenses: expenseMap[m] ?? 0,
      supplementary: suppMap[m] ?? 0,
      savings: (incomeMap[m] ?? 0) - (expenseMap[m] ?? 0),
    }))
  );
});

export default router;
