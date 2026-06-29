<template>
  <div class="add-fuel">
    <div class="page-header">
      <button class="btn btn-ghost" @click="router.back()">←</button>
      <h1 class="page-title">⛽ Isi BBM</h1>
      <div style="width:36px" />
    </div>

    <div class="form-body px">
      <div class="input-group">
        <label class="input-label">Jenis BBM *</label>
        <div class="fuel-grid">
          <button
            v-for="f in fuelTypes"
            :key="f.value"
            class="fuel-btn"
            :class="{ active: form.fuelType === f.value }"
            @click="form.fuelType = f.value"
          >
            {{ f.label }}
          </button>
        </div>
      </div>

      <div class="row-2">
        <div class="input-group">
          <label class="input-label">Total Bayar (Rp) *</label>
          <input v-model.number="form.totalCost" type="number" class="input" placeholder="50000" />
        </div>
        <div class="input-group">
          <label class="input-label">Liter</label>
          <input v-model.number="form.liters" type="number" step="0.1" class="input" placeholder="4.5" />
        </div>
      </div>

      <div class="row-2">
        <div class="input-group">
          <label class="input-label">Odometer (km) *</label>
          <input v-model.number="form.kmAtFill" type="number" class="input" placeholder="12450" />
        </div>
        <div class="input-group">
          <label class="input-label">Harga/Liter</label>
          <input v-model.number="form.pricePerLiter" type="number" class="input" placeholder="10500" />
        </div>
      </div>

      <div class="input-group">
        <label class="input-label">Tanggal</label>
        <input v-model="form.filledAt" type="date" class="input" />
      </div>

      <div class="full-tank">
        <label class="toggle-row">
          <span class="input-label" style="margin:0">Full tank</span>
          <input type="checkbox" v-model="form.isFull" />
        </label>
      </div>

      <div class="input-group">
        <label class="input-label">Catatan</label>
        <input v-model="form.note" class="input" placeholder="SPBU Pertamina Blok M..." />
      </div>

      <p v-if="error" class="error-msg">{{ error }}</p>

      <button class="btn btn-primary btn-full submit-btn" :disabled="loading" @click="handleSubmit">
        {{ loading ? 'Menyimpan...' : '⛽ Simpan' }}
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

const fuelTypes = [
  { value: 'PERTALITE', label: 'Pertalite' },
  { value: 'PERTAMAX', label: 'Pertamax' },
  { value: 'PERTAMAX_TURBO', label: 'Turbo' },
  { value: 'PERTAMINA_DEX', label: 'Dex' },
  { value: 'SHELL_V_POWER', label: 'Shell' },
]

const today = new Date().toISOString().split('T')[0]

const form = reactive({
  fuelType: 'PERTALITE',
  totalCost: undefined as number | undefined,
  liters: undefined as number | undefined,
  kmAtFill: undefined as number | undefined,
  pricePerLiter: undefined as number | undefined,
  isFull: true,
  filledAt: today,
  note: '',
})

async function handleSubmit() {
  if (!form.totalCost || !form.kmAtFill) {
    error.value = 'Total bayar dan odometer wajib diisi'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await api.post(`/motorcycles/${id.value}/fuel`, form)
    router.push(`/garage/${id.value}`)
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Gagal menyimpan'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.add-fuel { padding-bottom: 40px; }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px; position: sticky; top: 0; z-index: 50;
  background: rgba(10,10,15,0.9); backdrop-filter: blur(16px);
}
.page-title { font-size: 18px; font-weight: 700; }
.px { padding: 0 16px; }
.form-body { display: flex; flex-direction: column; gap: 16px; padding-top: 8px; }
.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.fuel-grid { display: flex; gap: 6px; flex-wrap: wrap; }
.fuel-btn {
  padding: 8px 14px; background: var(--bg-card2); border: 1px solid var(--border);
  border-radius: 99px; cursor: pointer; color: var(--text-secondary);
  font-size: 12px; font-weight: 600; font-family: inherit; transition: all 0.15s;
}
.fuel-btn.active { background: rgba(245,158,11,0.15); border-color: var(--amber); color: var(--amber); }

.toggle-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 14px; background: var(--bg-input); border-radius: var(--radius-sm);
  cursor: pointer;
}

.error-msg { padding: 10px 14px; background: rgba(239,68,68,0.1); color: var(--red); border-radius: var(--radius-xs); font-size: 13px; }
.submit-btn { margin-top: 8px; height: 52px; font-size: 16px; }
</style>
