import { Router, type Request, type Response } from "express";
import { db, savingsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateSavingsBody,
  UpdateSavingsBody,
  UpdateSavingsParams,
  DeleteSavingsParams,
  ListSavingsQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/savings", async (req: Request, res: Response): Promise<void> => {
  const parsed = ListSavingsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { month, year, investmentType } = parsed.data;

  const conditions = [];
  if (month) {
    conditions.push(sql`to_char(${savingsTable.date}, 'YYYY-MM') = ${month}`);
  } else if (year) {
    conditions.push(sql`to_char(${savingsTable.date}, 'YYYY') = ${year}`);
  }
  if (investmentType) {
    conditions.push(eq(savingsTable.investmentType, investmentType));
  }

  const rows = await db
    .select()
    .from(savingsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${savingsTable.date} DESC`);

  res.json(
    rows.map((r) => ({
      id: r.id,
      date: r.date,
      amount: parseFloat(r.amount),
      investmentType: r.investmentType,
      description: r.description,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/savings", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateSavingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const { date, amount, investmentType, description, notes } = parsed.data;
  const [row] = await db
    .insert(savingsTable)
    .values({ date, amount: String(amount), investmentType, description, notes })
    .returning();
  res.status(201).json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    investmentType: row.investmentType,
    description: row.description,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  });
});

router.patch("/savings/:id", async (req: Request, res: Response): Promise<void> => {
  const paramParsed = UpdateSavingsParams.safeParse(req.params);
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateSavingsBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { id } = paramParsed.data;
  const updates: Record<string, unknown> = {};
  const body = bodyParsed.data;
  if (body.date !== undefined) updates.date = body.date;
  if (body.amount !== undefined) updates.amount = String(body.amount);
  if (body.investmentType !== undefined) updates.investmentType = body.investmentType;
  if (body.description !== undefined) updates.description = body.description;
  if (body.notes !== undefined) updates.notes = body.notes;

  const [row] = await db.update(savingsTable).set(updates).where(eq(savingsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    investmentType: row.investmentType,
    description: row.description,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
  });
});

router.delete("/savings/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = DeleteSavingsParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { id } = parsed.data;
  const [row] = await db.delete(savingsTable).where(eq(savingsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.status(204).end();
});

export default router;
