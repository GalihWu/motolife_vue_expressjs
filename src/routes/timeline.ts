import { Router, Response } from 'express'
import { prisma } from '../utils/prisma'
import { authenticate, AuthRequest } from '../middleware/auth'

export const timelineRouter = Router()
timelineRouter.use(authenticate)

// GET /api/motorcycles/:motorcycleId/timeline
timelineRouter.get('/:motorcycleId/timeline', async (req: AuthRequest, res: Response): Promise<void> => {
  const motorcycle = await prisma.motorcycle.findFirst({
    where: { id: req.params.motorcycleId, userId: req.userId }
  })
  if (!motorcycle) {
    res.status(404).json({ error: 'Motor tidak ditemukan' })
    return
  }

  const { limit = '50', offset = '0' } = req.query

  // Fetch all activity types in parallel
  const [services, fuelLogs, expenses] = await Promise.all([
    prisma.serviceRecord.findMany({
      where: { motorcycleId: req.params.motorcycleId },
      include: { items: true },
      orderBy: { serviceDate: 'desc' },
    }),
    prisma.fuelLog.findMany({
      where: { motorcycleId: req.params.motorcycleId },
      orderBy: { filledAt: 'desc' },
    }),
    prisma.expense.findMany({
      where: {
        motorcycleId: req.params.motorcycleId,
        category: { notIn: ['FUEL', 'SERVICE'] } // avoid duplicates
      },
      orderBy: { date: 'desc' },
    }),
  ])

  // Normalize into timeline items
  const timeline: any[] = [
    ...services.map(s => ({
      id: s.id,
      type: 'service',
      subtype: s.type,
      title: s.title,
      description: s.description,
      workshop: s.workshop,
      km: s.kmAtService,
      cost: s.totalCost,
      items: s.items,
      date: s.serviceDate,
      icon: getServiceIcon(s.type),
      color: getServiceColor(s.type),
    })),
    ...fuelLogs.map(f => ({
      id: f.id,
      type: 'fuel',
      title: `Isi ${formatFuelType(f.fuelType)}`,
      km: f.kmAtFill,
      cost: f.totalCost,
      liters: f.liters,
      fuelType: f.fuelType,
      date: f.filledAt,
      icon: '⛽',
      color: 'amber',
    })),
    ...expenses.map(e => ({
      id: e.id,
      type: 'expense',
      subtype: e.category,
      title: e.title,
      cost: e.amount,
      note: e.note,
      date: e.date,
      icon: getExpenseIcon(e.category),
      color: 'slate',
    })),
  ]

  // Sort by date descending
  timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  // Group by month-year
  const grouped: Record<string, any[]> = {}
  timeline.forEach(item => {
    const date = new Date(item.date)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const label = date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
    if (!grouped[key]) grouped[key] = []
    grouped[key].push({ ...item, groupLabel: label })
  })

  const groups = Object.entries(grouped)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, items]) => ({
      key,
      label: items[0]?.groupLabel,
      items: items.slice(Number(offset), Number(offset) + Number(limit)),
      count: items.length,
    }))

  res.json({
    groups,
    total: timeline.length,
  })
})

function getServiceIcon(type: string): string {
  const map: Record<string, string> = {
    PERIODIC: '🔧',
    PART_CHANGE: '🔩',
    REPAIR: '🛠️',
    WASH: '🫧',
    OTHER: '📋',
  }
  return map[type] || '🔧'
}

function getServiceColor(type: string): string {
  const map: Record<string, string> = {
    PERIODIC: 'blue',
    PART_CHANGE: 'violet',
    REPAIR: 'red',
    WASH: 'cyan',
    OTHER: 'gray',
  }
  return map[type] || 'blue'
}

function getExpenseIcon(category: string): string {
  const map: Record<string, string> = {
    PARKING: '🅿️',
    TOLL: '🛣️',
    ACCESSORIES: '🎨',
    TAX: '📄',
    INSURANCE: '🛡️',
    WASH: '🫧',
    OTHER: '💰',
  }
  return map[category] || '💰'
}

function formatFuelType(type: string): string {
  const map: Record<string, string> = {
    PERTALITE: 'Pertalite',
    PERTAMAX: 'Pertamax',
    PERTAMAX_TURBO: 'Pertamax Turbo',
    PERTAMINA_DEX: 'Pertamina Dex',
    SHELL_V_POWER: 'Shell V-Power',
    OTHER: 'BBM',
  }
  return map[type] || type
}
