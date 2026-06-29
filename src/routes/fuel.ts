import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'

// ─── FUEL ────────────────────────────────────────────────────────────────────
export const fuelRouter = Router()
fuelRouter.use(authenticate)

const fuelSchema = z.object({
  fuelType: z.enum(['PERTALITE', 'PERTAMAX', 'PERTAMAX_TURBO', 'PERTAMINA_DEX', 'SHELL_V_POWER', 'OTHER']),
  liters: z.number().positive().optional(),
  totalCost: z.number().int().positive(),
  kmAtFill: z.number().int().min(0),
  pricePerLiter: z.number().int().optional(),
  isFull: z.boolean().default(true),
  note: z.string().optional(),
  filledAt: z.string().optional(),
})

async function verifyOwnership(motorcycleId: string, userId: string) {
  const m = await prisma.motorcycle.findFirst({ where: { id: motorcycleId, userId } })
  return !!m
}

fuelRouter.get('/:motorcycleId/fuel', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const logs = await prisma.fuelLog.findMany({
    where: { motorcycleId: req.params.motorcycleId },
    orderBy: { filledAt: 'desc' }
  })

  // Calculate km/liter for each log
  const logsWithEfficiency = logs.map((log, index) => {
    const prevLog = logs[index + 1] // older
    let kmPerLiter = null
    if (prevLog && log.liters) {
      const kmDiff = log.kmAtFill - prevLog.kmAtFill
      kmPerLiter = Math.round((kmDiff / log.liters) * 10) / 10
    }
    return { ...log, calculatedKmPerLiter: kmPerLiter }
  })

  res.json(logsWithEfficiency)
})

fuelRouter.post('/:motorcycleId/fuel', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const result = fuelSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.errors[0].message })
    return
  }

  const { filledAt, ...data } = result.data

  const log = await prisma.fuelLog.create({
    data: {
      ...data,
      motorcycleId: req.params.motorcycleId,
      filledAt: filledAt ? new Date(filledAt) : new Date(),
    }
  })

  // Update motorcycle KM
  const motorcycle = await prisma.motorcycle.findUnique({ where: { id: req.params.motorcycleId } })
  if (motorcycle && data.kmAtFill > motorcycle.currentKm) {
    await prisma.motorcycle.update({
      where: { id: req.params.motorcycleId },
      data: { currentKm: data.kmAtFill }
    })
  }

  res.status(201).json(log)
})

fuelRouter.delete('/:motorcycleId/fuel/:logId', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }
  await prisma.fuelLog.delete({ where: { id: req.params.logId } })
  res.json({ message: 'Log BBM berhasil dihapus' })
})
