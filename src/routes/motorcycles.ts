import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'
import { randomBytes } from 'crypto'

export const motorcycleRouter = Router()
motorcycleRouter.use(authenticate)

const motorcycleSchema = z.object({
  nickname: z.string().optional(),
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
  licensePlate: z.string().min(1),
  color: z.string().optional(),
  engineCC: z.number().int().optional(),
  chassisNo: z.string().optional(),
  engineNo: z.string().optional(),
  currentKm: z.number().int().min(0).default(0),
  purchaseKm: z.number().int().min(0).default(0),
  purchaseDate: z.string().optional(),
})

// GET /api/motorcycles
motorcycleRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycles = await prisma.motorcycle.findMany({
    where: { userId: req.userId, isActive: true },
    include: {
      serviceRecords: { orderBy: { serviceDate: 'desc' }, take: 1 },
      components: { where: { isActive: true } },
      reminders: { where: { isActive: true, isDismissed: false } },
    },
    orderBy: { createdAt: 'asc' }
  })
  res.json(motorcycles)
})

// GET /api/motorcycles/:id
motorcycleRouter.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycle = await prisma.motorcycle.findFirst({
    where: { id: req.params.id, userId: req.userId },
    include: {
      documents: true,
      components: { where: { isActive: true } },
      reminders: { where: { isActive: true } },
    }
  })

  if (!motorcycle) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  res.json(motorcycle)
})

// POST /api/motorcycles
motorcycleRouter.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const result = motorcycleSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.errors[0].message })
    return
  }

  const qrCode = `ML-${randomBytes(4).toString('hex').toUpperCase()}`

  const motorcycle = await prisma.motorcycle.create({
    data: {
      ...result.data,
      userId: req.userId!,
      purchaseDate: result.data.purchaseDate ? new Date(result.data.purchaseDate) : undefined,
      qrCode,
    }
  })

  // Create initial KM log
  await prisma.kmLog.create({
    data: { motorcycleId: motorcycle.id, km: result.data.currentKm }
  })

  // Auto-create default reminders
  await prisma.reminder.createMany({
    data: [
      {
        motorcycleId: motorcycle.id,
        type: 'OIL_CHANGE',
        title: 'Ganti Oli',
        triggerKm: result.data.currentKm + 2500,
        intervalKm: 2500,
      },
      {
        motorcycleId: motorcycle.id,
        type: 'SERVICE',
        title: 'Servis Berkala',
        triggerKm: result.data.currentKm + 5000,
        intervalKm: 5000,
      }
    ]
  })

  res.status(201).json(motorcycle)
})

// PATCH /api/motorcycles/:id
motorcycleRouter.patch('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycle = await prisma.motorcycle.findFirst({
    where: { id: req.params.id, userId: req.userId }
  })

  if (!motorcycle) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const updated = await prisma.motorcycle.update({
    where: { id: req.params.id },
    data: {
      ...req.body,
      purchaseDate: req.body.purchaseDate ? new Date(req.body.purchaseDate) : undefined,
    }
  })

  // If KM updated, log it
  if (req.body.currentKm && req.body.currentKm !== motorcycle.currentKm) {
    await prisma.kmLog.create({
      data: { motorcycleId: motorcycle.id, km: req.body.currentKm }
    })
  }

  res.json(updated)
})

// DELETE /api/motorcycles/:id (soft delete)
motorcycleRouter.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycle = await prisma.motorcycle.findFirst({
    where: { id: req.params.id, userId: req.userId }
  })

  if (!motorcycle) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  await prisma.motorcycle.update({
    where: { id: req.params.id },
    data: { isActive: false }
  })

  res.json({ message: 'Motor berhasil dihapus' })
})
