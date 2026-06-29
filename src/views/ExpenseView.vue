<template>
  <div class="expense-view">
    <div class="page-header">
      <h1 class="page-title">Pengeluaran</h1>
    </div>

    <div class="px" v-if="loading">
      <div class="skeleton" style="height:120px;margin-bottom:12px;" />
      <div class="skeleton" style="height:200px;" />
    </div>

    <template v-else>
      <!-- Motor selector -->
      <div class="px moto-tabs" v-if="store.motorcycles.length > 1">
        <button
          v-for="m in store.motorcycles"
          :key="m.id"
          class="moto-tab"
          :class="{ active: selectedId === m.id }"
          @click="selectedId = m.id"
        >
          {{ m.nickname || m.model }}
        </button>
      </div>

      <!-- Summary cards -->
      <div class="px" v-if="summary">
        <div class="summary-hero card">
          <p class="summary-label">Total Pengeluaran</p>
          <p class="summary-total">{{ formatRupiahFull(totalAll) }}</p>
          <p class="summary-period">Sejak kepemilikan</p>
        </div>
      </div>

      <!-- Bar chart (simple CSS) -->
      <div class="px section" v-if="monthlyStats.length">
        <p class="section-title">6 Bulan Terakhir</p>
        <div class="bar-chart card">
          <div class="bars">
            <div v-for="m in monthlyStats" :key="m.label" class="bar-col">
              <div class="bar-wrap">
                <div
                  class="bar-fill"
                  :style="{
                    height: barHeight(m.total) + '%',
                    background: 'var(--accent)'
                  }"
                />
              </div>
              <span class="bar-label">{{ m.label }}</span>
              <span class="bar-val">{{ formatRupiah(m.total) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Category breakdown -->
      <div class="px section" v-if="categoryTotals.length">
        <p class="section-title">Kategori</p>
        <div class="cat-list">
          <div v-for="cat in categoryTotals" :key="cat.category" class="cat-item card-sm">
            <span class="cat-icon">{{ cat.icon }}</span>
            <div class="cat-info">
              <p class="cat-name">{{ cat.label }}</p>
              <div class="progress-track" style="height:4px;margin-top:4px">
                <div
                  class="progress-bar"
                  :style="{ width: cat.pct + '%', background: 'var(--accent)' }"
                />
              </div>
            </div>
            <span class="cat-amount">{{ formatRupiah(cat.total) }}</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useMotorcycleStore } from '@/stores/dashboard'
import { api } from '@/composables/api'
import { formatRupiah, formatRupiahFull } from '@/composables/format'

const store = useMotorcycleStore()
const loading = ref(true)
const selectedId = ref('')
const monthlyStats = ref<any[]>([])
const allServices = ref<any[]>([])
const allFuel = ref<any[]>([])
const allExpenses = ref<any[]>([])

const totalAll = computed(() => {
  const s = allServices.value.reduce((sum: number, x: any) => sum + (x.totalCost || 0), 0)
  const f = allFuel.value.reduce((sum: number, x: any) => sum + (x.totalCost || 0), 0)
  const e = allExpenses.value.reduce((sum: number, x: any) => sum + (x.amount || 0), 0)
  return s + f + e
})

const summary = computed(() => !!selectedId.value)

const maxBar = computed(() => Math.max(...monthlyStats.value.map((m: any) => m.total), 1))
function barHeight(total: number) {
  return Math.round((total / maxBar.value) * 100)
}

const catDefs = [
  { value: 'service', label: 'Servis', icon: '🔧' },
  { value: 'fuel', label: 'BBM', icon: '⛽' },
  { value: 'parking', label: 'Parkir', icon: '🅿️' },
  { value: 'toll', label: 'Tol', icon: '🛣️' },
  { value: 'accessories', label: 'Aksesori', icon: '🎨' },
  { value: 'tax', label: 'Pajak', icon: '📄' },
  { value: 'other', label: 'Lainnya', icon: '💰' },
]

const categoryTotals = computed(() => {
  const serviceTotal = allServices.value.reduce((s: number, x: any) => s + (x.totalCost || 0), 0)
  const fuelTotal = allFuel.value.reduce((s: number, x: any) => s + (x.totalCost || 0), 0)
  const expByCategory: Record<string, number> = {}
  for (const e of allExpenses.value) {
    const k = e.category?.toLowerCase() || 'other'
    expByCategory[k] = (expByCategory[k] || 0) + e.amount
  }

  const items = [
    { category: 'service', label: 'Servis', icon: '🔧', total: serviceTotal },
    { category: 'fuel', label: 'BBM', icon: '⛽', total: fuelTotal },
    ...Object.entries(expByCategory).map(([k, v]) => {
      const def = catDefs.find(c => c.value === k) || catDefs[catDefs.length - 1]
      return { category: k, label: def.label, icon: def.icon, total: v }
    })
  ].filter(i => i.total > 0).sort((a, b) => b.total - a.total)

  const max = Math.max(...items.map(i => i.total), 1)
  return items.map(i => ({ ...i, pct: Math.round((i.total / max) * 100) }))
})

async function loadData() {
  if (!selectedId.value) return
  loading.value = true
  try {
    const [services, fuel, expenses, stats] = await Promise.all([
      api.get(`/motorcycles/${selectedId.value}/services`),
      api.get(`/motorcycles/${selectedId.value}/fuel`),
      api.get(`/motorcycles/${selectedId.value}/expenses`),
      api.get(`/dashboard/${selectedId.value}/stats`),
    ])
    allServices.value = services.data
    allFuel.value = fuel.data
    allExpenses.value = expenses.data
    monthlyStats.value = stats.data.monthlyStats
  } finally {
    loading.value = false
  }
}

watch(selectedId, loadData)

onMounted(async () => {
  await store.fetchAll()
  if (store.motorcycles.length) {
    selectedId.value = store.motorcycles[0].id
  }
  loading.value = false
})
</script>

<style scoped>
.expense-view { padding-bottom: 80px; }
.page-header {
  padding: 20px 16px 16px;
  position: sticky; top: 0; z-index: 50;
  background: rgba(10,10,15,0.9); backdrop-filter: blur(16px);
}
.page-title { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
.px { padding: 0 16px; }
.section { margin-top: 20px; }
.section-title { font-size: 11px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }

.moto-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 12px; margin-bottom: 4px; }
.moto-tab {
  padding: 6px 14px; background: var(--bg-card2); border: 1px solid var(--border);
  border-radius: 99px; cursor: pointer; color: var(--text-secondary);
  font-size: 13px; font-weight: 600; font-family: inherit; white-space: nowrap; transition: all 0.15s;
}
.moto-tab.active { background: rgba(108,92,231,0.15); border-color: var(--accent); color: var(--accent-light); }

.summary-hero { text-align: center; padding: 24px; }
.summary-label { font-size: 12px; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.06em; }
.summary-total { font-size: 32px; font-weight: 900; letter-spacing: -1px; margin: 4px 0; }
.summary-period { font-size: 12px; color: var(--text-muted); }

/* Bar chart */
.bar-chart { padding: 20px 12px 12px; }
.bars { display: flex; align-items: flex-end; gap: 6px; height: 120px; }
.bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; }
.bar-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; }
.bar-fill { width: 100%; border-radius: 4px 4px 0 0; min-height: 4px; transition: height 0.5s ease; opacity: 0.85; }
.bar-label { font-size: 9px; color: var(--text-muted); }
.bar-val { font-size: 9px; color: var(--text-secondary); display: none; }

/* Category list */
.cat-list { display: flex; flex-direction: column; gap: 8px; }
.cat-item { display: flex; align-items: center; gap: 10px; }
.cat-icon { font-size: 20px; }
.cat-info { flex: 1; }
.cat-name { font-size: 14px; font-weight: 600; }
.cat-amount { font-size: 14px; font-weight: 700; color: var(--accent-light); }
</style>
