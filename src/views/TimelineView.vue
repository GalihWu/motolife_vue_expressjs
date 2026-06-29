<template>
  <div class="timeline-view">
    <div class="page-header">
      <button class="btn btn-ghost" @click="router.back()">←</button>
      <h1 class="page-title">Timeline</h1>
      <div style="width:36px" />
    </div>

    <div v-if="loading" class="px">
      <div class="skeleton" style="height:80px;margin-bottom:8px;" v-for="i in 5" :key="i" />
    </div>

    <div v-else-if="!groups.length" class="empty-state">
      <div class="empty-state-icon">📋</div>
      <p class="empty-state-title">Belum ada aktivitas</p>
      <p class="empty-state-desc">Mulai catat servis, isi BBM, atau pengeluaran motormu</p>
    </div>

    <div v-else class="timeline-content px">
      <div v-for="group in groups" :key="group.key" class="month-group">
        <div class="month-label">{{ group.label }}</div>
        <div class="timeline-items">
          <div
            v-for="item in group.items"
            :key="item.id"
            class="timeline-item"
          >
            <div class="tl-line">
              <div class="tl-dot" :class="`dot-${item.color || 'gray'}`">
                {{ item.icon }}
              </div>
              <div class="tl-tail" />
            </div>
            <div class="tl-body card-sm">
              <div class="tl-top">
                <p class="tl-title">{{ item.title }}</p>
                <span v-if="item.cost" class="tl-cost">{{ formatRupiah(item.cost) }}</span>
              </div>
              <div class="tl-meta">
                <span v-if="item.workshop" class="tl-meta-item">📍 {{ item.workshop }}</span>
                <span v-if="item.km" class="tl-meta-item">🛣️ {{ item.km.toLocaleString('id-ID') }} km</span>
                <span v-if="item.liters" class="tl-meta-item">⛽ {{ item.liters }}L</span>
              </div>
              <p class="tl-date">{{ formatDateShort(item.date) }}</p>
              <!-- Service items -->
              <div v-if="item.items?.length" class="tl-items">
                <span v-for="si in item.items" :key="si.id" class="tl-chip">{{ si.name }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/composables/api'
import { formatRupiah, formatDateShort } from '@/composables/format'

const route = useRoute()
const router = useRouter()
const id = computed(() => route.params.id as string)
const groups = ref<any[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await api.get(`/motorcycles/${id.value}/timeline`)
    groups.value = res.data.groups
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.timeline-view { padding-bottom: 80px; }

.page-header {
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

.page-title { font-size: 18px; font-weight: 700; }
.px { padding: 0 16px; }

.timeline-content { display: flex; flex-direction: column; gap: 24px; padding-top: 8px; }

.month-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 12px;
}

.timeline-items { display: flex; flex-direction: column; gap: 0; }

.timeline-item {
  display: flex;
  gap: 12px;
  padding-bottom: 12px;
}

.tl-line {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  width: 36px;
}

.tl-dot {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
  border: 2px solid transparent;
}

.dot-blue { background: rgba(59,130,246,0.15); border-color: rgba(59,130,246,0.3); }
.dot-amber { background: rgba(245,158,11,0.15); border-color: rgba(245,158,11,0.3); }
.dot-violet { background: rgba(139,92,246,0.15); border-color: rgba(139,92,246,0.3); }
.dot-red { background: rgba(239,68,68,0.15); border-color: rgba(239,68,68,0.3); }
.dot-cyan { background: rgba(6,182,212,0.15); border-color: rgba(6,182,212,0.3); }
.dot-gray { background: rgba(100,100,120,0.15); border-color: rgba(100,100,120,0.2); }

.tl-tail {
  flex: 1;
  width: 2px;
  background: var(--border);
  margin-top: 6px;
}

.timeline-item:last-child .tl-tail { display: none; }

.tl-body {
  flex: 1;
  margin-bottom: 12px;
}

.tl-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.tl-title { font-size: 14px; font-weight: 600; flex: 1; }
.tl-cost { font-size: 13px; font-weight: 700; color: var(--accent-light); white-space: nowrap; }

.tl-meta { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.tl-meta-item { font-size: 11px; color: var(--text-secondary); }

.tl-date { font-size: 11px; color: var(--text-muted); margin-top: 4px; }

.tl-items { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
.tl-chip {
  font-size: 10px;
  padding: 2px 8px;
  background: var(--bg-input);
  border-radius: 99px;
  color: var(--text-secondary);
}
</style>
