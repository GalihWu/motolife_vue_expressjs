import { Router, Response } from 'express'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'

export const dashboardRouter = Router()
dashboardRouter.use(authenticate)

// Calculate health score for a motorcycle
function calculateHealthScore(components: any[], currentKm: number): {
  score: number
  breakdown: Record<string, number>
} {
  const breakdown: Record<string, number> = {}
  const weights: Record<string, number> = {
    OLI: 25,
    BAN_DEPAN: 10,
    BAN_BELAKANG: 15,
    KAMPAS_REM_DEPAN: 8,
    KAMPAS_REM_BELAKANG: 7,
    AKI: 15,
    BUSI: 5,
    FILTER_UDARA: 5,
    CVT_BELT: 10,
  }

  let totalWeight = 0
  let totalScore = 0

  for (const comp of components) {
    const weight = weights[comp.componentType] || 5
    let healthPct = 100

    if (comp.expectedLifeKm && comp.installedKm != null) {
      const usedKm = currentKm - comp.installedKm
      healthPct = Math.max(0, Math.round((1 - usedKm / comp.expectedLifeKm) * 100))
    } else if (comp.expectedLifeDays && comp.installedDate) {
      const daysSince = Math.floor(
        (Date.now() - new Date(comp.installedDate).getTime()) / (1000 * 60 * 60 * 24)
      )
      healthPct = Math.max(0, Math.round((1 - daysSince / comp.expectedLifeDays) * 100))
    }

    breakdown[comp.componentType] = healthPct
    totalWeight += weight
    totalScore += healthPct * weight
  }

  const score = totalWeight > 0 ? Math.round(totalScore / totalWeight) : 85

  return { score, breakdown }
}

// GET /api/dashboard
dashboardRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycles = await prisma.motorcycle.findMany({
    where: { userId: req.userId, isActive: true },
    include: {
      components: { where: { isActive: true } },
      serviceRecords: { orderBy: { serviceDate: 'desc' }, take: 1 },
      reminders: { where: { isActive: true, isDismissed: false } },
      fuelLogs: { orderBy: { filledAt: 'desc' }, take: 5 },
    }
  })

  // Current month expenses
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)

  const motorcycleIds = motorcycles.map(m => m.id)

  const [monthlyService, monthlyFuel, monthlyExpenses] = await Promise.all([
    prisma.serviceRecord.aggregate({
      where: {
        motorcycleId: { in: motorcycleIds },
        serviceDate: { gte: startOfMonth, lte: endOfMonth }
      },
      _sum: { totalCost: true }
    }),
    prisma.fuelLog.aggregate({
      where: {
        motorcycleId: { in: motorcycleIds },
        filledAt: { gte: startOfMonth, lte: endOfMonth }
      },
      _sum: { totalCost: true }
    }),
    prisma.expense.aggregate({
      where: {
        motorcycleId: { in: motorcycleIds },
        date: { gte: startOfMonth, lte: endOfMonth }
      },
      _sum: { amount: true }
    })
  ])

  const totalMonthlyExpense =
    (monthlyService._sum.totalCost || 0) +
    (monthlyFuel._sum.totalCost || 0) +
    (monthlyExpenses._sum.amount || 0)

  const dashboardMotorcycles = motorcycles.map(m => {
    const { score, breakdown } = calculateHealthScore(m.components, m.currentKm)
    const lastService = m.serviceRecords[0]
    const nextServiceKm = lastService?.nextServiceKm

    // Estimate km/day based on last 3 fuel logs
    let kmPerDay = 40 // default
    if (m.fuelLogs.length >= 2) {
      const sortedLogs = m.fuelLogs.sort((a, b) => 
        new Date(a.filledAt).getTime() - new Date(b.filledAt).getTime()
      )
      const oldest = sortedLogs[0]
      const newest = sortedLogs[sortedLogs.length - 1]
      const kmDiff = newest.kmAtFill - oldest.kmAtFill
      const daysDiff = Math.max(1, Math.floor(
        (new Date(newest.filledAt).getTime() - new Date(oldest.filledAt).getTime()) / (1000 * 60 * 60 * 24)
      ))
      kmPerDay = Math.round(kmDiff / daysDiff)
    }

    const kmUntilService = nextServiceKm ? nextServiceKm - m.currentKm : null
    const daysUntilService = kmUntilService && kmPerDay > 0
      ? Math.round(kmUntilService / kmPerDay)
      : null

    return {
      id: m.id,
      nickname: m.nickname,
      brand: m.brand,
      model: m.model,
      year: m.year,
      licensePlate: m.licensePlate,
      color: m.color,
      currentKm: m.currentKm,
      healthScore: score,
      healthBreakdown: breakdown,
      lastService,
      nextServiceKm,
      kmUntilService,
      daysUntilService,
      kmPerDay,
      reminders: m.reminders,
      activeRemindersCount: m.reminders.length,
    }
  })

  res.json({
    motorcycles: dashboardMotorcycles,
    summary: {
      totalMotorcycles: motorcycles.length,
      totalMonthlyExpense,
      monthlyFuel: monthlyFuel._sum.totalCost || 0,
      monthlyService: monthlyService._sum.totalCost || 0,
      monthlyOther: monthlyExpenses._sum.amount || 0,
    }
  })
})

// GET /api/dashboard/:motorcycleId/stats
dashboardRouter.get('/:motorcycleId/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycle = await prisma.motorcycle.findFirst({
    where: { id: req.params.motorcycleId, userId: req.userId }
  })
  if (!motorcycle) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  // Monthly expenses for the last 6 months
  const months = []
  for (let i = 5; i >= 0; i--) {
    const date = new Date()
    date.setMonth(date.getMonth() - i)
    months.push({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })
    })
  }

  const monthlyStats = await Promise.all(
    months.map(async ({ year, month, label }) => {
      const start = new Date(year, month - 1, 1)
      const end = new Date(year, month, 0)

      const [service, fuel, other] = await Promise.all([
        prisma.serviceRecord.aggregate({
          where: { motorcycleId: motorcycle.id, serviceDate: { gte: start, lte: end } },
          _sum: { totalCost: true }
        }),
        prisma.fuelLog.aggregate({
          where: { motorcycleId: motorcycle.id, filledAt: { gte: start, lte: end } },
          _sum: { totalCost: true }
        }),
        prisma.expense.aggregate({
          where: { motorcycleId: motorcycle.id, date: { gte: start, lte: end } },
          _sum: { amount: true }
        })
      ])

      return {
        label,
        service: service._sum.totalCost || 0,
        fuel: fuel._sum.totalCost || 0,
        other: other._sum.amount || 0,
        total: (service._sum.totalCost || 0) + (fuel._sum.totalCost || 0) + (other._sum.amount || 0)
      }
    })
  )

  res.json({ monthlyStats })
})
