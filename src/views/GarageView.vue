<template>
  <div class="garage">
    <div class="page-header">
      <h1 class="page-title">Garasi</h1>
      <router-link to="/garage/add" class="btn btn-primary">+ Tambah</router-link>
    </div>

    <div class="px" v-if="store.loading">
      <div class="skeleton" style="height:120px;margin-bottom:10px;" v-for="i in 2" :key="i" />
    </div>

    <div class="px" v-else-if="!store.motorcycles.length">
      <div class="empty-state">
        <div class="empty-state-icon">🏍️</div>
        <p class="empty-state-title">Garasi kosong</p>
        <p class="empty-state-desc">Tambahkan motor pertamamu untuk mulai mencatat</p>
        <router-link to="/garage/add" class="btn btn-primary">Tambah Motor</router-link>
      </div>
    </div>

    <div class="px motorcycle-list" v-else>
      <div
        v-for="m in store.motorcycles"
        :key="m.id"
        class="moto-card card"
        @click="router.push(`/garage/${m.id}`)"
      >
        <div class="moto-top">
          <div class="moto-info">
            <p class="moto-brand">{{ m.brand }}</p>
            <h3 class="moto-model">{{ m.nickname || m.model }}</h3>
            <p class="moto-plate">{{ m.licensePlate }} · {{ m.year }}</p>
          </div>
          <div class="moto-score-wrap">
            <div class="moto-score" :style="{ color: getHealthColor(healthScores[m.id] || 85) }">
              {{ healthScores[m.id] || '—' }}
            </div>
            <p class="moto-score-label">health</p>
          </div>
        </div>

        <div class="moto-km">
          <span>{{ m.currentKm.toLocaleString('id-ID') }} km</span>
        </div>

        <div class="moto-actions" @click.stop>
          <router-link :to="`/garage/${m.id}/fuel/add`" class="moto-action">⛽ BBM</router-link>
          <router-link :to="`/garage/${m.id}/service/add`" class="moto-action">🔧 Servis</router-link>
          <router-link :to="`/garage/${m.id}/timeline`" class="moto-action">📋 Timeline</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useMotorcycleStore } from '@/stores/dashboard'
import { useDashboardStore } from '@/stores/dashboard'
import { getHealthColor } from '@/composables/format'

const store = useMotorcycleStore()
const dashboard = useDashboardStore()
const router = useRouter()

const healthScores = ref<Record<string, number>>({})

onMounted(async () => {
  await store.fetchAll()
  await dashboard.fetch()
  if (dashboard.data?.motorcycles) {
    for (const m of dashboard.data.motorcycles) {
      healthScores.value[m.id] = m.healthScore
    }
  }
})
</script>

<style scoped>
.garage { padding-bottom: 80px; }

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 16px 16px;
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(10,10,15,0.9);
  backdrop-filter: blur(16px);
}

.page-title { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
.px { padding: 0 16px; }

.motorcycle-list { display: flex; flex-direction: column; gap: 12px; }

.moto-card {
  cursor: pointer;
  transition: transform 0.15s;
}
.moto-card:active { transform: scale(0.99); }

.moto-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.moto-brand {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-light);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.moto-model {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.3px;
  margin-top: 2px;
}

.moto-plate {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.moto-score-wrap { text-align: right; }
.moto-score { font-size: 32px; font-weight: 800; line-height: 1; }
.moto-score-label { font-size: 10px; color: var(--text-muted); }

.moto-km {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 12px 0 12px;
  padding: 8px 12px;
  background: var(--bg-input);
  border-radius: var(--radius-xs);
  display: inline-block;
}

.moto-actions {
  display: flex;
  gap: 8px;
  border-top: 1px solid var(--border);
  padding-top: 12px;
  margin-top: 4px;
}

.moto-action {
  flex: 1;
  text-align: center;
  padding: 8px;
  background: var(--bg-input);
  border-radius: var(--radius-xs);
  text-decoration: none;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  transition: all 0.15s;
}
.moto-action:hover { color: var(--text); }
</style>
