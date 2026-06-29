import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'

async function verifyOwnership(motorcycleId: string, userId: string) {
  return !!(await prisma.motorcycle.findFirst({ where: { id: motorcycleId, userId } }))
}

// ─── EXPENSES ────────────────────────────────────────────────────────────────
export const expenseRouter = Router()
expenseRouter.use(authenticate)

const expenseSchema = z.object({
  category: z.enum(['SERVICE', 'FUEL', 'PARKING', 'TOLL', 'ACCESSORIES', 'TAX', 'INSURANCE', 'WASH', 'OTHER']),
  title: z.string().min(1),
  amount: z.number().int().positive(),
  note: z.string().optional(),
  date: z.string().optional(),
})

expenseRouter.get('/:motorcycleId/expenses', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const { month, year } = req.query
  const where: any = { motorcycleId: req.params.motorcycleId }

  if (month && year) {
    const start = new Date(Number(year), Number(month) - 1, 1)
    const end = new Date(Number(year), Number(month), 0)
    where.date = { gte: start, lte: end }
  }

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: { date: 'desc' }
  })

  res.json(expenses)
})

expenseRouter.post('/:motorcycleId/expenses', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const result = expenseSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.errors[0].message })
    return
  }

  const { date, ...data } = result.data
  const expense = await prisma.expense.create({
    data: {
      ...data,
      motorcycleId: req.params.motorcycleId,
      date: date ? new Date(date) : new Date(),
    }
  })

  res.status(201).json(expense)
})

expenseRouter.delete('/:motorcycleId/expenses/:expenseId', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }
  await prisma.expense.delete({ where: { id: req.params.expenseId } })
  res.json({ message: 'Pengeluaran berhasil dihapus' })
})
