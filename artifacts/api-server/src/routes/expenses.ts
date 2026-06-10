import { Router, type Request, type Response } from "express";
import { db, expensesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateExpenseBody,
  UpdateExpenseBody,
  UpdateExpenseParams,
  DeleteExpenseParams,
  ListExpensesQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/expenses", async (req: Request, res: Response): Promise<void> => {
  const parsed = ListExpensesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { month, year, category, expenseType } = parsed.data;

  const conditions = [];
  if (month) {
    conditions.push(sql`to_char(${expensesTable.date}, 'YYYY-MM') = ${month}`);
  } else if (year) {
    conditions.push(sql`to_char(${expensesTable.date}, 'YYYY') = ${year}`);
  }
  if (category) {
    conditions.push(eq(expensesTable.category, category));
  }
  if (expenseType) {
    conditions.push(eq(expensesTable.expenseType, expenseType));
  }

  const rows = await db
    .select()
    .from(expensesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${expensesTable.date} DESC`);

  res.json(
    rows.map((r) => ({
      id: r.id,
      date: r.date,
      amount: parseFloat(r.amount),
      category: r.category,
      description: r.description,
      expenseType: r.expenseType,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/expenses", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const { date, amount, category, description, expenseType } = parsed.data;
  const [row] = await db
    .insert(expensesTable)
    .values({ date, amount: String(amount), category, description, expenseType: expenseType ?? "variable" })
    .returning();
  res.status(201).json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    category: row.category,
    description: row.description,
    expenseType: row.expenseType,
    createdAt: row.createdAt.toISOString(),
  });
});

router.patch("/expenses/:id", async (req: Request, res: Response): Promise<void> => {
  const paramParsed = UpdateExpenseParams.safeParse(req.params);
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateExpenseBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { id } = paramParsed.data;
  const updates: Record<string, unknown> = {};
  const body = bodyParsed.data;
  if (body.date !== undefined) updates.date = body.date;
  if (body.amount !== undefined) updates.amount = String(body.amount);
  if (body.category !== undefined) updates.category = body.category;
  if (body.description !== undefined) updates.description = body.description;
  if (body.expenseType !== undefined) updates.expenseType = body.expenseType;

  const [row] = await db.update(expensesTable).set(updates).where(eq(expensesTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    category: row.category,
    description: row.description,
    expenseType: row.expenseType,
    createdAt: row.createdAt.toISOString(),
  });
});

router.delete("/expenses/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = DeleteExpenseParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { id } = parsed.data;
  const [row] = await db.delete(expensesTable).where(eq(expensesTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.status(204).end();
});

export default router;
