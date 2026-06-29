import { Router } from 'express'
import { authenticate } from '../middleware/auth'
import { prisma } from '../utils/prisma'

export const reminderRouter = Router()

reminderRouter.use(authenticate)

// GET /api/motorcycles/:id/reminders
reminderRouter.get('/:id/reminders', async (req, res) => {
  try {
    const { id } = req.params
    const userId = (req as any).userId

    const moto = await prisma.motorcycle.findFirst({ where: { id, userId } })
    if (!moto) return res.status(404).json({ message: 'Not found' })

    const reminders = await prisma.reminder.findMany({
      where: { motorcycleId: id, isDismissed: false },
      orderBy: { createdAt: 'desc' }
    })

    const enriched = reminders.map(r => {
      let isUrgent = false
      let dueIn = null

      if (r.triggerKm) {
        const kmLeft = r.triggerKm - moto.currentKm
        dueIn = kmLeft
        isUrgent = kmLeft <= 500
      }
      if (r.triggerDate) {
        const daysLeft = Math.ceil((r.triggerDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        dueIn = daysLeft
        isUrgent = daysLeft <= 7
      }

      return { ...r, isUrgent, dueIn }
    })

    res.json(enriched)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/motorcycles/:id/reminders
reminderRouter.post('/:id/reminders', async (req, res) => {
  try {
    const { id } = req.params
    const userId = (req as any).userId
    const { type, title, triggerKm, triggerDate, intervalKm, intervalDays } = req.body

    const moto = await prisma.motorcycle.findFirst({ where: { id, userId } })
    if (!moto) return res.status(404).json({ message: 'Not found' })

    const reminder = await prisma.reminder.create({
      data: {
        motorcycleId: id,
        type,
        title,
        triggerKm: triggerKm ? parseInt(triggerKm) : null,
        triggerDate: triggerDate ? new Date(triggerDate) : null,
        intervalKm: intervalKm ? parseInt(intervalKm) : null,
        intervalDays: intervalDays ? parseInt(intervalDays) : null,
      }
    })

    res.status(201).json(reminder)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH /api/motorcycles/:id/reminders/:rid/dismiss
reminderRouter.patch('/:id/reminders/:rid/dismiss', async (req, res) => {
  try {
    const { id, rid } = req.params
    const userId = (req as any).userId

    const moto = await prisma.motorcycle.findFirst({ where: { id, userId } })
    if (!moto) return res.status(404).json({ message: 'Not found' })

    await prisma.reminder.update({ where: { id: rid }, data: { isDismissed: true } })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})
