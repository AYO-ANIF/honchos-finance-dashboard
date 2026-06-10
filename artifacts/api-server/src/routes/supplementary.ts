import { Router, type Request, type Response } from "express";
import { db, supplementaryTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateSupplementaryBody,
  UpdateSupplementaryBody,
  UpdateSupplementaryParams,
  DeleteSupplementaryParams,
  ListSupplementaryQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/supplementary", async (req: Request, res: Response): Promise<void> => {
  const parsed = ListSupplementaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { year } = parsed.data;

  const conditions = [];
  if (year) {
    conditions.push(sql`to_char(${supplementaryTable.date}, 'YYYY') = ${year}`);
  }

  const rows = await db
    .select()
    .from(supplementaryTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`${supplementaryTable.date} DESC`);

  res.json(
    rows.map((r) => ({
      id: r.id,
      date: r.date,
      amount: parseFloat(r.amount),
      description: r.description,
      fundedBy: r.fundedBy,
      notes: r.notes ?? null,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/supplementary", async (req: Request, res: Response): Promise<void> => {
  const parsed = CreateSupplementaryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const { date, amount, description, fundedBy, notes } = parsed.data;
  const [row] = await db
    .insert(supplementaryTable)
    .values({ date, amount: String(amount), description, fundedBy, notes: notes ?? null })
    .returning();
  res.status(201).json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    description: row.description,
    fundedBy: row.fundedBy,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  });
});

router.patch("/supplementary/:id", async (req: Request, res: Response): Promise<void> => {
  const paramParsed = UpdateSupplementaryParams.safeParse(req.params);
  if (!paramParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateSupplementaryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { id } = paramParsed.data;
  const updates: Record<string, unknown> = {};
  const body = bodyParsed.data;
  if (body.date !== undefined) updates.date = body.date;
  if (body.amount !== undefined) updates.amount = String(body.amount);
  if (body.description !== undefined) updates.description = body.description;
  if (body.fundedBy !== undefined) updates.fundedBy = body.fundedBy;
  if (body.notes !== undefined) updates.notes = body.notes;

  const [row] = await db.update(supplementaryTable).set(updates).where(eq(supplementaryTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.json({
    id: row.id,
    date: row.date,
    amount: parseFloat(row.amount),
    description: row.description,
    fundedBy: row.fundedBy,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  });
});

router.delete("/supplementary/:id", async (req: Request, res: Response): Promise<void> => {
  const parsed = DeleteSupplementaryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const { id } = parsed.data;
  const [row] = await db.delete(supplementaryTable).where(eq(supplementaryTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Not found" });
    return;
  }
  res.status(204).end();
});

export default router;
