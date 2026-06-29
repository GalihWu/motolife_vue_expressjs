import { Router, Response } from 'express'
import { z } from 'zod'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'

export const serviceRouter = Router()
serviceRouter.use(authenticate)

const serviceSchema = z.object({
  type: z.enum(['PERIODIC', 'PART_CHANGE', 'REPAIR', 'WASH', 'OTHER']),
  title: z.string().min(1),
  description: z.string().optional(),
  workshop: z.string().optional(),
  kmAtService: z.number().int().min(0),
  totalCost: z.number().int().min(0).default(0),
  serviceDate: z.string(),
  nextServiceKm: z.number().int().optional(),
  nextServiceDate: z.string().optional(),
  items: z.array(z.object({
    name: z.string(),
    type: z.enum(['PART', 'LABOR', 'FLUID', 'OTHER']),
    cost: z.number().int().default(0),
    quantity: z.number().int().default(1),
    brand: z.string().optional(),
  })).optional(),
})

async function verifyOwnership(motorcycleId: string, userId: string) {
  const m = await prisma.motorcycle.findFirst({ where: { id: motorcycleId, userId } })
  return !!m
}

// GET /api/motorcycles/:motorcycleId/services
serviceRouter.get('/:motorcycleId/services', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const services = await prisma.serviceRecord.findMany({
    where: { motorcycleId: req.params.motorcycleId },
    include: { items: true },
    orderBy: { serviceDate: 'desc' }
  })

  res.json(services)
})

// POST /api/motorcycles/:motorcycleId/services
serviceRouter.post('/:motorcycleId/services', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const result = serviceSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.errors[0].message })
    return
  }

  const { items, serviceDate, nextServiceDate, ...data } = result.data

  const service = await prisma.serviceRecord.create({
    data: {
      ...data,
      motorcycleId: req.params.motorcycleId,
      serviceDate: new Date(serviceDate),
      nextServiceDate: nextServiceDate ? new Date(nextServiceDate) : undefined,
      items: items ? { create: items } : undefined,
    },
    include: { items: true }
  })

  // Update motorcycle KM if this service has higher KM
  const motorcycle = await prisma.motorcycle.findUnique({
    where: { id: req.params.motorcycleId }
  })
  if (motorcycle && data.kmAtService > motorcycle.currentKm) {
    await prisma.motorcycle.update({
      where: { id: req.params.motorcycleId },
      data: { currentKm: data.kmAtService }
    })
    await prisma.kmLog.create({
      data: { motorcycleId: req.params.motorcycleId, km: data.kmAtService }
    })
  }

  res.status(201).json(service)
})

// DELETE /api/motorcycles/:motorcycleId/services/:serviceId
serviceRouter.delete('/:motorcycleId/services/:serviceId', async (req: AuthRequest, res: Response): Promise<void> => {
  if (!await verifyOwnership(req.params.motorcycleId, req.userId!)) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  await prisma.serviceRecord.delete({
    where: { id: req.params.serviceId }
  })

  res.json({ message: 'Riwayat servis berhasil dihapus' })
})
