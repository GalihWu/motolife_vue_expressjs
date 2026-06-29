<template>
  <div class="home">
    <!-- Header -->
    <div class="home-header">
      <div>
        <p class="greeting">Halo, {{ auth.user?.name?.split(' ')[0] }} 👋</p>
        <p class="greeting-sub">{{ todayStr }}</p>
      </div>
      <button class="avatar-btn" @click="showLogout = !showLogout">
        <span class="avatar">{{ initial }}</span>
      </button>
    </div>

    <!-- Logout popup -->
    <transition name="fade">
      <div v-if="showLogout" class="logout-popup card-sm">
        <button class="btn btn-danger btn-full" @click="handleLogout">Keluar</button>
      </div>
    </transition>

    <!-- Loading -->
    <template v-if="dashboard.loading">
      <div class="px">
        <div class="skeleton" style="height:180px;margin-bottom:12px;" />
        <div class="skeleton" style="height:100px;margin-bottom:12px;" />
        <div class="skeleton" style="height:140px;" />
      </div>
    </template>

    <template v-else-if="dashboard.data">
      <!-- Primary motorcycle card -->
      <div class="px" v-if="primary">
        <div class="hero-card" @click="router.push(`/garage/${primary.id}`)">
          <div class="hero-top">
            <div>
              <p class="hero-brand">{{ primary.brand }}</p>
              <h2 class="hero-model">{{ primary.model }}</h2>
              <p class="hero-plate">{{ primary.licensePlate }}</p>
            </div>
            <div class="health-ring" :style="{ '--score': primary.healthScore }">
              <svg viewBox="0 0 60 60">
                <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="5"/>
                <circle
                  cx="30" cy="30" r="24" fill="none"
                  :stroke="healthColor(primary.healthScore)" stroke-width="5"
                  stroke-linecap="round"
                  stroke-dasharray="150.8"
                  :stroke-dashoffset="150.8 - (150.8 * primary.healthScore / 100)"
                  transform="rotate(-90 30 30)"
                />
              </svg>
              <div class="ring-score">
                <span class="ring-num">{{ primary.healthScore }}</span>
              </div>
            </div>
          </div>

          <div class="hero-km">
            <span class="km-icon">🛣️</span>
            <span class="km-val">{{ primary.currentKm.toLocaleString('id-ID') }} km</span>
            <span class="km-label">odometer</span>
          </div>

          <div class="hero-next" v-if="primary.kmUntilService">
            <div class="next-dot" :style="{ background: primary.kmUntilService < 500 ? 'var(--red)' : 'var(--green)' }" />
            <span>Servis berikutnya <strong>{{ primary.kmUntilService.toLocaleString('id-ID') }} km</strong> lagi</span>
            <span v-if="primary.daysUntilService" class="next-days">~{{ primary.daysUntilService }} hari</span>
          </div>
        </div>
      </div>

      <!-- No motorcycle CTA -->
      <div v-else-if="!dashboard.data.motorcycles.length" class="px">
        <div class="empty-card card">
          <div class="empty-state-icon">🏍️</div>
          <p class="empty-state-title">Belum ada motor</p>
          <p class="empty-state-desc">Tambah motormu untuk mulai melacak kondisi dan pengeluaran</p>
          <router-link to="/garage/add" class="btn btn-primary">Tambah Motor</router-link>
        </div>
      </div>

      <!-- Monthly summary -->
      <div class="px section">
        <p class="section-title">Bulan ini</p>
        <div class="summary-grid">
          <div class="summary-card card-sm">
            <span class="summary-icon">🔧</span>
            <span class="summary-amount">{{ fmt(dashboard.data.summary.monthlyService) }}</span>
            <span class="summary-label">Servis</span>
          </div>
          <div class="summary-card card-sm">
            <span class="summary-icon">⛽</span>
            <span class="summary-amount">{{ fmt(dashboard.data.summary.monthlyFuel) }}</span>
            <span class="summary-label">BBM</span>
          </div>
          <div class="summary-card card-sm">
            <span class="summary-icon">💳</span>
            <span class="summary-amount">{{ fmt(dashboard.data.summary.totalMonthlyExpense) }}</span>
            <span class="summary-label">Total</span>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div class="px section" v-if="primary">
        <p class="section-title">Catat sekarang</p>
        <div class="quick-actions">
          <router-link :to="`/garage/${primary.id}/fuel/add`" class="quick-btn">
            <span class="qb-icon">⛽</span>
            <span>Isi BBM</span>
          </router-link>
          <router-link :to="`/garage/${primary.id}/service/add`" class="quick-btn">
            <span class="qb-icon">🔧</span>
            <span>Servis</span>
          </router-link>
          <router-link :to="`/garage/${primary.id}/expense/add`" class="quick-btn">
            <span class="qb-icon">💰</span>
            <span>Pengeluaran</span>
          </router-link>
          <router-link :to="`/garage/${primary.id}/timeline`" class="quick-btn">
            <span class="qb-icon">📋</span>
            <span>Timeline</span>
          </router-link>
        </div>
      </div>

      <!-- Active reminders -->
      <div class="px section" v-if="primary?.reminders?.length">
        <p class="section-title">Pengingat</p>
        <div class="reminders-list">
          <div
            v-for="r in primary.reminders.slice(0,3)"
            :key="r.id"
            class="reminder-item card-sm"
          >
            <span class="reminder-icon">🔔</span>
            <div class="reminder-info">
              <p class="reminder-title">{{ r.title }}</p>
              <p class="reminder-sub" v-if="r.triggerKm">
                Pada {{ r.triggerKm.toLocaleString('id-ID') }} km
                <span v-if="primary.currentKm < r.triggerKm" class="km-remaining">
                  ({{ (r.triggerKm - primary.currentKm).toLocaleString('id-ID') }} km lagi)
                </span>
              </p>
            </div>
            <span
              class="badge"
              :class="primary.currentKm >= r.triggerKm ? 'badge-red' : 'badge-green'"
            >
              {{ primary.currentKm >= r.triggerKm ? 'Segera!' : 'OK' }}
            </span>
          </div>
        </div>
      </div>

      <!-- Other motorcycles -->
      <div class="px section" v-if="otherMotorcycles.length">
        <p class="section-title">Garasi lainnya</p>
        <div class="other-list">
          <div
            v-for="m in otherMotorcycles"
            :key="m.id"
            class="other-item card-sm"
            @click="router.push(`/garage/${m.id}`)"
          >
            <div class="other-info">
              <p class="other-name">{{ m.nickname || `${m.brand} ${m.model}` }}</p>
              <p class="other-km">{{ m.currentKm.toLocaleString('id-ID') }} km</p>
            </div>
            <div class="other-score" :style="{ color: healthColor(m.healthScore) }">
              {{ m.healthScore }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDashboardStore } from '@/stores/dashboard'
import { useAuthStore } from '@/stores/auth'
import { formatRupiah, getHealthColor } from '@/composables/format'

const dashboard = useDashboardStore()
const auth = useAuthStore()
const router = useRouter()
const showLogout = ref(false)

const initial = computed(() => auth.user?.name?.charAt(0).toUpperCase() || 'U')
const primary = computed(() => dashboard.data?.motorcycles?.[0])
const otherMotorcycles = computed(() => dashboard.data?.motorcycles?.slice(1) || [])

const todayStr = computed(() =>
  new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
)

const fmt = (n: number) => formatRupiah(n)
const healthColor = (score: number) => getHealthColor(score)

function handleLogout() {
  auth.logout()
  router.push('/login')
}

onMounted(() => dashboard.fetch())
</script>

<style scoped>
.home { padding-bottom: 80px; }

.home-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 20px 16px;
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(10,10,15,0.9);
  backdrop-filter: blur(16px);
}

.greeting {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.3px;
}

.greeting-sub {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 1px;
}

.avatar-btn {
  background: none;
  border: none;
  cursor: pointer;
  position: relative;
}

.avatar {
  width: 36px;
  height: 36px;
  background: var(--accent);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: white;
}

.logout-popup {
  position: absolute;
  right: 20px;
  top: 68px;
  z-index: 200;
  width: 140px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.4);
}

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

/* Hero card */
.hero-card {
  background: linear-gradient(135deg, #1a1728 0%, #0f0f1e 100%);
  border: 1px solid rgba(108,92,231,0.25);
  border-radius: 20px;
  padding: 20px;
  cursor: pointer;
  transition: transform 0.2s;
}
.hero-card:active { transform: scale(0.99); }

.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.hero-brand {
  font-size: 11px;
  font-weight: 600;
  color: var(--accent-light);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.hero-model {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.5px;
  margin-top: 2px;
}

.hero-plate {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.health-ring {
  position: relative;
  width: 60px;
  height: 60px;
  flex-shrink: 0;
}

.health-ring svg {
  width: 60px;
  height: 60px;
}

.ring-score {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ring-num {
  font-size: 14px;
  font-weight: 800;
}

.hero-km {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(255,255,255,0.04);
  border-radius: var(--radius-sm);
  margin-bottom: 12px;
}

.km-icon { font-size: 16px; }
.km-val { font-size: 16px; font-weight: 700; }
.km-label { font-size: 12px; color: var(--text-secondary); margin-left: auto; }

.hero-next {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.next-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.hero-next strong { color: var(--text); }
.next-days {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-muted);
}

/* Summary */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.summary-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 8px;
  text-align: center;
}

.summary-icon { font-size: 20px; }
.summary-amount { font-size: 15px; font-weight: 700; }
.summary-label { font-size: 10px; color: var(--text-secondary); }

/* Quick actions */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.quick-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 8px;
  background: var(--bg-card2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  text-decoration: none;
  color: var(--text);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  transition: all 0.15s;
}
.quick-btn:active { transform: scale(0.95); }
.qb-icon { font-size: 22px; }

/* Reminders */
.reminders-list { display: flex; flex-direction: column; gap: 8px; }

.reminder-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reminder-icon { font-size: 18px; }

.reminder-info { flex: 1; }
.reminder-title { font-size: 14px; font-weight: 600; }
.reminder-sub { font-size: 12px; color: var(--text-secondary); margin-top: 1px; }
.km-remaining { color: var(--accent-light); }

/* Other motorcycles */
.other-list { display: flex; flex-direction: column; gap: 8px; }
.other-item {
  display: flex;
  align-items: center;
  cursor: pointer;
  transition: opacity 0.15s;
}
.other-item:active { opacity: 0.7; }
.other-info { flex: 1; }
.other-name { font-size: 14px; font-weight: 600; }
.other-km { font-size: 12px; color: var(--text-secondary); }
.other-score { font-size: 20px; font-weight: 800; }

/* Empty state */
.empty-card {
  text-align: center;
  padding: 40px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
</style>
