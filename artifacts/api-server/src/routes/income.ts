import { Router, type Request, type Response } from "express";
import { db, incomeTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateIncomeBody,
  UpdateIncomeBody,
  UpdateIncomeParams,
  DeleteIncomeParams,
  ListIncomeQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/income", async (req: Request, res: Response): Promise<void> => {
  const parsed = ListIncomeQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { month, year } = parsed.data;

  const conditions = [];
  if (month) {
    conditions.push(sql`to_char(${incomeTable.date}, 'YYYY-MM') = ${month}`);
  } else if (year) {
    conditions.push(sql`to_char(${incomeTable.date}, 'YYYY') = ${year}`);
  }

  const rows = await db
    .select()
    .from(incomeTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${incomeTable.date} DESC`);

  res.json(
    rows.map((r) => ({
      id: r.id,
      date: r.date,
      amount: parseFloat(r.amount),
      source: r.source,
      description: r.description,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/income", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateIncomeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const { date, amount, source, description } = parsed.data;
  const [row] = await db
    .insert(incomeTable)
    .values({ date, amount: String(amount), source, description })
    .returning();
  res.status(201).json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    source: row.source,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
  });
});

router.patch("/income/:id", async (req: Request, res: Response): Promise<void> => {
  const paramParsed = UpdateIncomeParams.safeParse(req.params);
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateIncomeBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { id } = paramParsed.data;
  const updates: Record<string, unknown> = {};
  const body = bodyParsed.data;
  if (body.date !== undefined) updates.date = body.date;
  if (body.amount !== undefined) updates.amount = String(body.amount);
  if (body.source !== undefined) updates.source = body.source;
  if (body.description !== undefined) updates.description = body.description;

  const [row] = await db.update(incomeTable).set(updates).where(eq(incomeTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    source: row.source,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
  });
});

router.delete("/income/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = DeleteIncomeParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { id } = parsed.data;
  const [row] = await db.delete(incomeTable).where(eq(incomeTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.status(204).end();
});

export default router;
