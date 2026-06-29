<template>
  <div class="moto-detail" v-if="moto">
    <!-- Header -->
    <div class="detail-header">
      <button class="btn btn-ghost" @click="router.back()">←</button>
      <div class="header-info">
        <p class="header-brand">{{ moto.brand }}</p>
        <h2 class="header-model">{{ moto.nickname || moto.model }}</h2>
      </div>
      <div style="width:36px" />
    </div>

    <!-- Health Score -->
    <div class="px">
      <div class="health-card">
        <div class="health-main">
          <div>
            <p class="health-label">Health Score</p>
            <div class="health-score" :style="{ color: healthColor(dashMoto?.healthScore || 85) }">
              {{ dashMoto?.healthScore || '—' }}
              <span class="health-max">/100</span>
            </div>
            <p class="health-status">{{ getHealthLabel(dashMoto?.healthScore || 85) }}</p>
          </div>
          <div class="health-arc">
            <svg viewBox="0 0 80 80" width="80" height="80">
              <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="7"/>
              <circle
                cx="40" cy="40" r="32" fill="none"
                :stroke="healthColor(dashMoto?.healthScore || 85)"
                stroke-width="7"
                stroke-linecap="round"
                stroke-dasharray="201"
                :stroke-dashoffset="201 - (201 * (dashMoto?.healthScore || 85) / 100)"
                transform="rotate(-90 40 40)"
              />
            </svg>
          </div>
        </div>

        <!-- Component bars -->
        <div class="comp-bars" v-if="dashMoto?.healthBreakdown">
          <div v-for="(val, key) in topComponents" :key="key" class="comp-row">
            <span class="comp-name">{{ getComponentLabel(key) }}</span>
            <div class="progress-track" style="flex:1">
              <div
                class="progress-bar"
                :style="{
                  width: val + '%',
                  background: val > 70 ? 'var(--green)' : val > 40 ? 'var(--amber)' : 'var(--red)'
                }"
              />
            </div>
            <span class="comp-pct" :style="{ color: val > 70 ? 'var(--green)' : val > 40 ? 'var(--amber)' : 'var(--red)' }">
              {{ val }}%
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Info -->
    <div class="px section">
      <p class="section-title">Informasi</p>
      <div class="info-grid card">
        <div class="info-item">
          <span class="info-label">No. Polisi</span>
          <span class="info-val">{{ moto.licensePlate }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Tahun</span>
          <span class="info-val">{{ moto.year }}</span>
        </div>
        <div class="info-item" v-if="moto.color">
          <span class="info-label">Warna</span>
          <span class="info-val">{{ moto.color }}</span>
        </div>
        <div class="info-item" v-if="moto.engineCC">
          <span class="info-label">CC Mesin</span>
          <span class="info-val">{{ moto.engineCC }} cc</span>
        </div>
        <div class="info-item">
          <span class="info-label">Odometer</span>
          <span class="info-val">{{ moto.currentKm.toLocaleString('id-ID') }} km</span>
        </div>
        <div class="info-item" v-if="moto.chassisNo">
          <span class="info-label">No. Rangka</span>
          <span class="info-val mono">{{ moto.chassisNo }}</span>
        </div>
      </div>
    </div>

    <!-- Documents -->
    <div class="px section" v-if="moto.documents?.length">
      <p class="section-title">Dokumen</p>
      <div class="docs-list">
        <div v-for="doc in moto.documents" :key="doc.id" class="doc-item card-sm">
          <span class="doc-icon">{{ docIcon(doc.type) }}</span>
          <div class="doc-info">
            <p class="doc-title">{{ doc.title }}</p>
            <p class="doc-exp" v-if="doc.expiryDate">
              Berlaku s/d {{ formatDate(doc.expiryDate) }}
            </p>
          </div>
          <span class="badge" :class="docBadgeClass(doc.expiryDate)">
            {{ docStatus(doc.expiryDate) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="px section">
      <p class="section-title">Aktivitas</p>
      <div class="actions-grid">
        <router-link :to="`/garage/${id}/service/add`" class="action-btn card-sm">
          <span class="action-icon">🔧</span>
          <span>Catat Servis</span>
        </router-link>
        <router-link :to="`/garage/${id}/fuel/add`" class="action-btn card-sm">
          <span class="action-icon">⛽</span>
          <span>Isi BBM</span>
        </router-link>
        <router-link :to="`/garage/${id}/expense/add`" class="action-btn card-sm">
          <span class="action-icon">💰</span>
          <span>Pengeluaran</span>
        </router-link>
        <router-link :to="`/garage/${id}/timeline`" class="action-btn card-sm">
          <span class="action-icon">📋</span>
          <span>Timeline</span>
        </router-link>
      </div>
    </div>

    <!-- Digital Passport -->
    <div class="px section">
      <div class="passport-card card">
        <div class="passport-header">
          <p class="passport-title">🔑 Digital Passport</p>
          <span class="badge badge-purple">QR Code</span>
        </div>
        <p class="passport-desc">
          Scan QR code untuk melihat riwayat lengkap motor ini. Berguna saat menjual motor.
        </p>
        <div class="qr-placeholder">
          <div class="qr-box">
            <p class="qr-code">{{ moto.qrCode }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Loading -->
  <div class="px" v-else>
    <div class="skeleton" style="height:300px;margin-top:80px;" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMotorcycleStore, useDashboardStore } from '@/stores/dashboard'
import { getHealthColor, getHealthLabel, getComponentLabel, formatDate } from '@/composables/format'

const route = useRoute()
const router = useRouter()
const motoStore = useMotorcycleStore()
const dashboard = useDashboardStore()

const id = computed(() => route.params.id as string)
const moto = ref<any>(null)

const dashMoto = computed(() =>
  dashboard.data?.motorcycles?.find((m: any) => m.id === id.value)
)

const topComponents = computed(() => {
  const breakdown = dashMoto.value?.healthBreakdown || {}
  const priority = ['OLI', 'BAN_BELAKANG', 'BAN_DEPAN', 'KAMPAS_REM_BELAKANG', 'AKI', 'CVT_BELT']
  const result: Record<string, number> = {}
  for (const key of priority) {
    if (key in breakdown) result[key] = breakdown[key]
  }
  // Fill remaining
  for (const [k, v] of Object.entries(breakdown)) {
    if (!(k in result) && Object.keys(result).length < 6) result[k] = v as number
  }
  return result
})

function healthColor(s: number) { return getHealthColor(s) }

function docIcon(type: string) {
  const map: Record<string, string> = {
    STNK: '📄', BPKB: '📋', PAJAK: '🧾', GARANSI: '🛡️', ASURANSI: '💳', OTHER: '📁'
  }
  return map[type] || '📄'
}

function docStatus(expiry: string | null): string {
  if (!expiry) return 'Aktif'
  const diff = new Date(expiry).getTime() - Date.now()
  if (diff < 0) return 'Kadaluarsa'
  if (diff < 30 * 24 * 3600 * 1000) return 'Segera'
  return 'Aktif'
}

function docBadgeClass(expiry: string | null): string {
  const s = docStatus(expiry)
  if (s === 'Kadaluarsa') return 'badge-red'
  if (s === 'Segera') return 'badge-amber'
  return 'badge-green'
}

onMounted(async () => {
  moto.value = await motoStore.fetchOne(id.value)
  if (!dashboard.data) await dashboard.fetch()
})
</script>

<style scoped>
.moto-detail { padding-bottom: 80px; }

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(10,10,15,0.9);
  backdrop-filter: blur(16px);
}

.header-brand {
  font-size: 10px;
  font-weight: 600;
  color: var(--accent-light);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  text-align: center;
}
.header-model { font-size: 16px; font-weight: 700; text-align: center; }

.px { padding: 0 16px; }
.section { margin-top: 20px; }
.section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 10px;
}

.health-card {
  background: linear-gradient(135deg, #1a1728 0%, #0f0f1e 100%);
  border: 1px solid rgba(108,92,231,0.2);
  border-radius: 20px;
  padding: 20px;
}

.health-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.health-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 4px;
}

.health-score {
  font-size: 48px;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -2px;
}
.health-max { font-size: 16px; font-weight: 400; color: var(--text-muted); }
.health-status { font-size: 13px; color: var(--text-secondary); margin-top: 4px; }

.comp-bars { display: flex; flex-direction: column; gap: 10px; }
.comp-row { display: flex; align-items: center; gap: 10px; }
.comp-name { font-size: 12px; color: var(--text-secondary); width: 120px; flex-shrink: 0; }
.comp-pct { font-size: 12px; font-weight: 700; width: 36px; text-align: right; }

.info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.info-item {
  padding: 12px;
  border-bottom: 1px solid var(--border);
  border-right: 1px solid var(--border);
}
.info-item:nth-child(even) { border-right: none; }
.info-item:nth-last-child(-n+2) { border-bottom: none; }
.info-label { font-size: 11px; color: var(--text-muted); display: block; margin-bottom: 4px; }
.info-val { font-size: 14px; font-weight: 600; }
.mono { font-family: monospace; font-size: 12px; }

.docs-list { display: flex; flex-direction: column; gap: 8px; }
.doc-item { display: flex; align-items: center; gap: 10px; }
.doc-icon { font-size: 20px; }
.doc-info { flex: 1; }
.doc-title { font-size: 14px; font-weight: 600; }
.doc-exp { font-size: 12px; color: var(--text-secondary); }

.actions-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.action-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  transition: all 0.15s;
}
.action-btn:active { opacity: 0.7; }
.action-icon { font-size: 22px; }

.passport-card {}
.passport-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.passport-title { font-size: 15px; font-weight: 700; }
.passport-desc { font-size: 13px; color: var(--text-secondary); margin-bottom: 16px; }
.qr-placeholder { display: flex; justify-content: center; }
.qr-box {
  width: 120px;
  height: 120px;
  background: white;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
}
.qr-code {
  font-size: 9px;
  font-family: monospace;
  color: #000;
  text-align: center;
  word-break: break-all;
}
</style>
