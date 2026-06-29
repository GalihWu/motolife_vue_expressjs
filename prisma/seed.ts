import { PrismaClient, FuelType, ServiceType, ComponentType, ItemType, DocumentType, ExpenseCategory, ReminderType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo123', 10)
  const user = await prisma.user.upsert({
    where: { email: 'galih@motolife.id' },
    update: {},
    create: {
      email: 'galih@motolife.id',
      name: 'Galih',
      password: hashedPassword,
    }
  })

  // Create motorcycle
  const vario = await prisma.motorcycle.upsert({
    where: { qrCode: 'ML-DEMO-001' },
    update: {},
    create: {
      userId: user.id,
      nickname: 'Vario Harian',
      brand: 'Honda',
      model: 'Vario 160',
      year: 2024,
      licensePlate: 'B 1234 ABC',
      color: 'Hitam',
      engineCC: 157,
      currentKm: 12450,
      purchaseKm: 0,
      purchaseDate: new Date('2024-01-15'),
      qrCode: 'ML-DEMO-001',
    }
  })

  // KM logs
  const kmLogs = [
    { km: 0, loggedAt: new Date('2024-01-15') },
    { km: 2500, loggedAt: new Date('2024-03-01') },
    { km: 5000, loggedAt: new Date('2024-05-01') },
    { km: 7500, loggedAt: new Date('2024-07-01') },
    { km: 10000, loggedAt: new Date('2024-09-01') },
    { km: 12450, loggedAt: new Date('2024-11-01') },
  ]
  for (const log of kmLogs) {
    await prisma.kmLog.create({ data: { motorcycleId: vario.id, ...log } })
  }

  // Service records
  const service1 = await prisma.serviceRecord.create({
    data: {
      motorcycleId: vario.id,
      type: ServiceType.PERIODIC,
      title: 'Servis Berkala 2.500 KM',
      workshop: 'AHASS Honda Mampang',
      kmAtService: 2500,
      totalCost: 185000,
      serviceDate: new Date('2024-03-01'),
      nextServiceKm: 5000,
      items: {
        create: [
          { name: 'Ganti Oli Shell AX7', type: ItemType.FLUID, cost: 85000 },
          { name: 'Jasa Servis', type: ItemType.LABOR, cost: 50000 },
          { name: 'Filter Oli', type: ItemType.PART, cost: 35000 },
          { name: 'Busi NGK', type: ItemType.PART, cost: 15000 },
        ]
      }
    }
  })

  const service2 = await prisma.serviceRecord.create({
    data: {
      motorcycleId: vario.id,
      type: ServiceType.PERIODIC,
      title: 'Servis Berkala 5.000 KM',
      workshop: 'AHASS Honda Mampang',
      kmAtService: 5000,
      totalCost: 235000,
      serviceDate: new Date('2024-05-01'),
      nextServiceKm: 7500,
      items: {
        create: [
          { name: 'Ganti Oli Shell AX7', type: ItemType.FLUID, cost: 85000 },
          { name: 'Jasa Servis', type: ItemType.LABOR, cost: 65000 },
          { name: 'Filter Udara', type: ItemType.PART, cost: 55000 },
          { name: 'Cek CVT', type: ItemType.LABOR, cost: 30000 },
        ]
      }
    }
  })

  await prisma.serviceRecord.create({
    data: {
      motorcycleId: vario.id,
      type: ServiceType.PART_CHANGE,
      title: 'Ganti Ban Belakang',
      workshop: 'Bengkel Agus Jaya',
      kmAtService: 8200,
      totalCost: 320000,
      serviceDate: new Date('2024-07-15'),
      items: {
        create: [
          { name: 'Ban IRC NR78 120/70-12', type: ItemType.PART, cost: 250000 },
          { name: 'Jasa Pasang + Balancing', type: ItemType.LABOR, cost: 70000 },
        ]
      }
    }
  })

  await prisma.serviceRecord.create({
    data: {
      motorcycleId: vario.id,
      type: ServiceType.WASH,
      title: 'Cuci Salon Motor',
      workshop: 'Salon Motor Bersih',
      kmAtService: 10000,
      totalCost: 75000,
      serviceDate: new Date('2024-09-10'),
      items: {
        create: [
          { name: 'Cuci + Salon', type: ItemType.LABOR, cost: 75000 },
        ]
      }
    }
  })

  // Fuel logs
  const fuelLogs = [
    { fuelType: FuelType.PERTAMAX, liters: 4.5, totalCost: 72000, kmAtFill: 1200, pricePerLiter: 16000, filledAt: new Date('2024-02-01') },
    { fuelType: FuelType.PERTAMAX, liters: 4.2, totalCost: 67200, kmAtFill: 1850, pricePerLiter: 16000, filledAt: new Date('2024-02-10') },
    { fuelType: FuelType.PERTALITE, liters: 5.0, totalCost: 52500, kmAtFill: 2600, pricePerLiter: 10500, filledAt: new Date('2024-02-20') },
    { fuelType: FuelType.PERTAMAX, liters: 4.8, totalCost: 76800, kmAtFill: 10800, pricePerLiter: 16000, filledAt: new Date('2024-10-01') },
    { fuelType: FuelType.PERTAMAX, liters: 4.5, totalCost: 72000, kmAtFill: 11500, pricePerLiter: 16000, filledAt: new Date('2024-10-15') },
    { fuelType: FuelType.PERTAMAX, liters: 4.6, totalCost: 73600, kmAtFill: 12100, pricePerLiter: 16000, filledAt: new Date('2024-10-28') },
  ]
  for (const log of fuelLogs) {
    await prisma.fuelLog.create({ data: { motorcycleId: vario.id, ...log } })
  }

  // Documents
  await prisma.document.createMany({
    data: [
      {
        motorcycleId: vario.id,
        type: DocumentType.STNK,
        title: 'STNK 2024',
        number: 'B1234ABC/2024',
        issueDate: new Date('2024-01-15'),
        expiryDate: new Date('2025-01-15'),
      },
      {
        motorcycleId: vario.id,
        type: DocumentType.PAJAK,
        title: 'Pajak Tahunan 2024',
        expiryDate: new Date('2025-01-15'),
      },
      {
        motorcycleId: vario.id,
        type: DocumentType.GARANSI,
        title: 'Garansi Mesin Honda',
        issueDate: new Date('2024-01-15'),
        expiryDate: new Date('2026-01-15'),
      }
    ]
  })

  // Component lives
  const components = [
    {
      componentType: ComponentType.OLI,
      brand: 'Shell AX7',
      installedDate: new Date('2024-09-01'),
      installedKm: 10000,
      expectedLifeKm: 2500,
    },
    {
      componentType: ComponentType.BAN_BELAKANG,
      brand: 'IRC NR78',
      installedDate: new Date('2024-07-15'),
      installedKm: 8200,
      expectedLifeKm: 15000,
    },
    {
      componentType: ComponentType.AKI,
      brand: 'Yuasa',
      installedDate: new Date('2024-01-15'),
      installedKm: 0,
      expectedLifeDays: 730,
    },
    {
      componentType: ComponentType.FILTER_UDARA,
      brand: 'Honda Original',
      installedDate: new Date('2024-05-01'),
      installedKm: 5000,
      expectedLifeKm: 10000,
    },
    {
      componentType: ComponentType.BUSI,
      brand: 'NGK',
      installedDate: new Date('2024-03-01'),
      installedKm: 2500,
      expectedLifeKm: 8000,
    },
    {
      componentType: ComponentType.CVT_BELT,
      brand: 'Honda Original',
      installedDate: new Date('2024-01-15'),
      installedKm: 0,
      expectedLifeKm: 25000,
    },
  ]
  for (const comp of components) {
    await prisma.componentLife.create({ data: { motorcycleId: vario.id, ...comp } })
  }

  // Expenses
  await prisma.expense.createMany({
    data: [
      {
        motorcycleId: vario.id,
        category: ExpenseCategory.TAX,
        title: 'Pajak Tahunan',
        amount: 285000,
        date: new Date('2024-01-20'),
      },
      {
        motorcycleId: vario.id,
        category: ExpenseCategory.ACCESSORIES,
        title: 'Beli Box Motor',
        amount: 450000,
        date: new Date('2024-02-05'),
      },
      {
        motorcycleId: vario.id,
        category: ExpenseCategory.PARKING,
        title: 'Parkir Bulan Oktober',
        amount: 95000,
        date: new Date('2024-10-31'),
      },
    ]
  })

  // Reminders
  await prisma.reminder.createMany({
    data: [
      {
        motorcycleId: vario.id,
        type: ReminderType.OIL_CHANGE,
        title: 'Ganti Oli',
        triggerKm: 12500,
        intervalKm: 2500,
        isActive: true,
      },
      {
        motorcycleId: vario.id,
        type: ReminderType.DOCUMENT_EXPIRY,
        title: 'Perpanjang STNK',
        triggerDate: new Date('2025-01-01'),
        isActive: true,
      },
    ]
  })

  console.log('✅ Seed completed!')
  console.log(`   User: galih@motolife.id / demo123`)
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
