export function formatRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    return `Rp${(amount / 1_000_000).toFixed(1).replace('.0', '')}jt`
  }
  if (amount >= 1_000) {
    return `Rp${(amount / 1_000).toFixed(0)}rb`
  }
  return `Rp${amount.toLocaleString('id-ID')}`
}

export function formatRupiahFull(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric'
  })
}

export function formatDateShort(date: string | Date): string {
  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}

export function formatKm(km: number): string {
  return `${km.toLocaleString('id-ID')} km`
}

export function getHealthColor(score: number): string {
  if (score >= 85) return '#22c55e'   // green
  if (score >= 70) return '#f59e0b'   // amber
  if (score >= 50) return '#ef4444'   // red
  return '#dc2626'
}

export function getHealthLabel(score: number): string {
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Good'
  if (score >= 60) return 'Fair'
  return 'Needs Attention'
}

export function getComponentLabel(type: string): string {
  const map: Record<string, string> = {
    OLI: 'Oli Mesin',
    BAN_DEPAN: 'Ban Depan',
    BAN_BELAKANG: 'Ban Belakang',
    KAMPAS_REM_DEPAN: 'Kampas Rem Depan',
    KAMPAS_REM_BELAKANG: 'Kampas Rem Belakang',
    AKI: 'Aki',
    BUSI: 'Busi',
    FILTER_UDARA: 'Filter Udara',
    FILTER_OLI: 'Filter Oli',
    RANTAI: 'Rantai',
    GEAR_SET: 'Gear Set',
    CVT_BELT: 'Belt CVT',
    CVT_ROLLER: 'Roller CVT',
    SHOCK_DEPAN: 'Shock Depan',
    SHOCK_BELAKANG: 'Shock Belakang',
    KOPLING: 'Kopling',
    OTHER: 'Komponen Lain',
  }
  return map[type] || type
}

export function timeAgo(date: string | Date): string {
  const now = Date.now()
  const d = new Date(date).getTime()
  const diff = now - d

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const week = 7 * day
  const month = 30 * day

  if (diff < minute) return 'Baru saja'
  if (diff < hour) return `${Math.floor(diff / minute)} menit lalu`
  if (diff < day) return `${Math.floor(diff / hour)} jam lalu`
  if (diff < week) return `${Math.floor(diff / day)} hari lalu`
  if (diff < month) return `${Math.floor(diff / week)} minggu lalu`
  return `${Math.floor(diff / month)} bulan lalu`
}
