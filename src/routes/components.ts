import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'

async function verifyOwnership(motorcycleId: string, userId: string) {
  return !!(await prisma.motorcycle.findFirst({ where: { id: motorcycleId, userId } }))
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────
export const componentRouter = Router()
componentRouter.use(authenticate)

const componentSchema = z.object({
  componentType: z.enum([
    'OLI', 'BAN_DEPAN', 'BAN_BELAKANG', 'KAMPAS_REM_DEPAN', 'KAMPAS_REM_BELAKANG',
    'AKI', 'BUSI', 'FILTER_UDARA', 'FILTER_OLI', 'RANTAI', 'GEAR_SET',
    'CVT_BELT', 'CVT_ROLLER', 'SHOCK_DEPAN', 'SHOCK_BELAKANG', 'KOPLING', 'OTHER'
  ]),
  brand: z.string().optional(),
  installedDate: z.string(),
  installedKm: z.number().int().min(0),
  expectedLifeKm: z.number().int().optional(),
  expectedLifeDays: z.number().int().optional(),
  note: z.string().optional(),
})

componentRouter.get('/:motorcycleId/components', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const components = await prisma.componentLife.findMany({
    where: { motorcycleId: req.params.motorcycleId, isActive: true },
    orderBy: { installedDate: 'desc' }
  })

  res.json(components)
})

componentRouter.post('/:motorcycleId/components', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const result = componentSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.errors[0].message })
    return
  }

  // Mark old component as replaced
  await prisma.componentLife.updateMany({
    where: {
      motorcycleId: req.params.motorcycleId,
      componentType: result.data.componentType,
      isActive: true
    },
    data: { isActive: false, replacedDate: new Date(), replacedKm: result.data.installedKm }
  })

  const component = await prisma.componentLife.create({
    data: {
      ...result.data,
      motorcycleId: req.params.motorcycleId,
      installedDate: new Date(result.data.installedDate),
    }
  })

  res.status(201).json(component)
})

// ─── REMINDERS ───────────────────────────────────────────────────────────────
export const reminderRouter = Router()
reminderRouter.use(authenticate)

reminderRouter.get('/:motorcycleId/reminders', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const reminders = await prisma.reminder.findMany({
    where: { motorcycleId: req.params.motorcycleId, isActive: true },
    orderBy: { triggerKm: 'asc' }
  })

  res.json(reminders)
})

reminderRouter.patch('/:motorcycleId/reminders/:reminderId/dismiss', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const reminder = await prisma.reminder.findUnique({ where: { id: req.params.reminderId } })
  if (!reminder) {
    res.status(404).json({ error: 'Reminder tidak ditemukan' })
    return
  }

  // If has interval, update the trigger instead of dismissing
  const updates: any = { lastTriggeredAt: new Date() }

  if (reminder.intervalKm && reminder.triggerKm) {
    updates.triggerKm = reminder.triggerKm + reminder.intervalKm
    updates.isDismissed = false
  } else if (reminder.intervalDays && reminder.triggerDate) {
    const next = new Date(reminder.triggerDate)
    next.setDate(next.getDate() + reminder.intervalDays)
    updates.triggerDate = next
    updates.isDismissed = false
  } else {
    updates.isDismissed = true
  }

  const updated = await prisma.reminder.update({
    where: { id: req.params.reminderId },
    data: updates
  })

  res.json(updated)
})
