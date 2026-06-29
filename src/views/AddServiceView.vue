<template>
  <div class="add-service">
    <div class="page-header">
      <button class="btn btn-ghost" @click="router.back()">←</button>
      <h1 class="page-title">Catat Servis</h1>
      <div style="width:36px" />
    </div>

    <div class="form-body px">
      <div class="input-group">
        <label class="input-label">Jenis Servis *</label>
        <div class="type-grid">
          <button
            v-for="t in serviceTypes"
            :key="t.value"
            class="type-btn"
            :class="{ active: form.type === t.value }"
            @click="form.type = t.value"
          >
            <span>{{ t.icon }}</span>
            <span>{{ t.label }}</span>
          </button>
        </div>
      </div>

      <div class="input-group">
        <label class="input-label">Judul *</label>
        <input v-model="form.title" class="input" placeholder="Contoh: Ganti Oli + Filter" />
      </div>

      <div class="input-group">
        <label class="input-label">Nama Bengkel</label>
        <input v-model="form.workshop" class="input" placeholder="AHASS Honda, Bengkel Agus..." />
      </div>

      <div class="row-2">
        <div class="input-group">
          <label class="input-label">KM Saat Servis *</label>
          <input v-model.number="form.kmAtService" type="number" class="input" />
        </div>
        <div class="input-group">
          <label class="input-label">Tanggal *</label>
          <input v-model="form.serviceDate" type="date" class="input" />
        </div>
      </div>

      <!-- Items -->
      <div class="input-group">
        <div class="items-header">
          <label class="input-label">Detail Item</label>
          <button class="btn btn-ghost" style="font-size:12px;padding:4px 8px;" @click="addItem">+ Tambah</button>
        </div>
        <div class="items-list">
          <div v-for="(item, idx) in form.items" :key="idx" class="item-row card-sm">
            <input v-model="item.name" class="input" placeholder="Nama item (Oli, Jasa, dll)" style="margin-bottom:8px" />
            <div class="item-row-2">
              <select v-model="item.type" class="input" style="flex:1">
                <option value="PART">Sparepart</option>
                <option value="LABOR">Jasa</option>
                <option value="FLUID">Cairan</option>
                <option value="OTHER">Lainnya</option>
              </select>
              <input v-model.number="item.cost" type="number" class="input" placeholder="Biaya" style="flex:1" />
              <button class="btn btn-ghost" style="padding:8px;color:var(--red)" @click="removeItem(idx)">✕</button>
            </div>
          </div>
        </div>
      </div>

      <div class="input-group">
        <label class="input-label">Total Biaya (Rp)</label>
        <input v-model.number="form.totalCost" type="number" class="input" :placeholder="calculatedTotal.toString()" />
        <p class="input-hint" v-if="calculatedTotal > 0">Dari detail item: Rp{{ calculatedTotal.toLocaleString('id-ID') }}</p>
      </div>

      <div class="input-group">
        <label class="input-label">Servis Berikutnya di KM</label>
        <input v-model.number="form.nextServiceKm" type="number" class="input" placeholder="Kosongkan jika tidak tahu" />
      </div>

      <div class="input-group">
        <label class="input-label">Catatan</label>
        <textarea v-model="form.description" class="input" rows="3" placeholder="Catatan tambahan..." style="resize:none" />
      </div>

      <p v-if="error" class="error-msg">{{ error }}</p>

      <button class="btn btn-primary btn-full submit-btn" :disabled="loading" @click="handleSubmit">
        {{ loading ? 'Menyimpan...' : '🔧 Simpan Servis' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/composables/api'

const route = useRoute()
const router = useRouter()
const id = computed(() => route.params.id as string)
const loading = ref(false)
const error = ref('')

const serviceTypes = [
  { value: 'PERIODIC', label: 'Berkala', icon: '🔧' },
  { value: 'PART_CHANGE', label: 'Ganti Part', icon: '🔩' },
  { value: 'REPAIR', label: 'Perbaikan', icon: '🛠️' },
  { value: 'WASH', label: 'Cuci', icon: '🫧' },
  { value: 'OTHER', label: 'Lainnya', icon: '📋' },
]

const today = new Date().toISOString().split('T')[0]

const form = reactive({
  type: 'PERIODIC',
  title: '',
  workshop: '',
  kmAtService: 0,
  serviceDate: today,
  totalCost: 0,
  nextServiceKm: undefined as number | undefined,
  description: '',
  items: [] as { name: string; type: string; cost: number }[]
})

const calculatedTotal = computed(() =>
  form.items.reduce((sum, i) => sum + (i.cost || 0), 0)
)

function addItem() {
  form.items.push({ name: '', type: 'PART', cost: 0 })
}

function removeItem(idx: number) {
  form.items.splice(idx, 1)
}

async function handleSubmit() {
  if (!form.title || !form.kmAtService) {
    error.value = 'Judul dan KM wajib diisi'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const totalCost = form.totalCost || calculatedTotal.value
    await api.post(`/motorcycles/${id.value}/services`, {
      ...form,
      totalCost,
      items: form.items.filter(i => i.name),
    })
    router.push(`/garage/${id.value}/timeline`)
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Gagal menyimpan'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.add-service { padding-bottom: 40px; }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px; position: sticky; top: 0; z-index: 50;
  background: rgba(10,10,15,0.9); backdrop-filter: blur(16px);
}
.page-title { font-size: 18px; font-weight: 700; }
.px { padding: 0 16px; }
.form-body { display: flex; flex-direction: column; gap: 16px; padding-top: 8px; }
.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.type-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.type-btn {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 10px 4px; background: var(--bg-card2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); cursor: pointer; color: var(--text-secondary);
  font-size: 10px; font-weight: 600; font-family: inherit; transition: all 0.15s;
}
.type-btn span:first-child { font-size: 18px; }
.type-btn.active { background: rgba(108,92,231,0.15); border-color: var(--accent); color: var(--accent-light); }

.items-header { display: flex; justify-content: space-between; align-items: center; }
.items-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.item-row { display: flex; flex-direction: column; gap: 0; }
.item-row-2 { display: flex; gap: 8px; align-items: center; }

.input-hint { font-size: 11px; color: var(--text-secondary); margin-top: 4px; }
.error-msg { padding: 10px 14px; background: rgba(239,68,68,0.1); color: var(--red); border-radius: var(--radius-xs); font-size: 13px; }
.submit-btn { margin-top: 8px; height: 52px; font-size: 16px; }
</style>
