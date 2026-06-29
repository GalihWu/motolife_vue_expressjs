<template>
  <div class="add-expense">
    <div class="page-header">
      <button class="btn btn-ghost" @click="router.back()">←</button>
      <h1 class="page-title">💰 Catat Pengeluaran</h1>
      <div style="width:36px" />
    </div>

    <div class="form-body px">
      <div class="input-group">
        <label class="input-label">Kategori *</label>
        <div class="cat-grid">
          <button
            v-for="c in categories"
            :key="c.value"
            class="cat-btn"
            :class="{ active: form.category === c.value }"
            @click="form.category = c.value"
          >
            <span>{{ c.icon }}</span>
            <span>{{ c.label }}</span>
          </button>
        </div>
      </div>

      <div class="input-group">
        <label class="input-label">Keterangan *</label>
        <input v-model="form.title" class="input" placeholder="Contoh: Parkir Bulanan, Beli Helm..." />
      </div>

      <div class="row-2">
        <div class="input-group">
          <label class="input-label">Jumlah (Rp) *</label>
          <input v-model.number="form.amount" type="number" class="input" placeholder="50000" />
        </div>
        <div class="input-group">
          <label class="input-label">Tanggal</label>
          <input v-model="form.date" type="date" class="input" />
        </div>
      </div>

      <div class="input-group">
        <label class="input-label">Catatan</label>
        <input v-model="form.note" class="input" placeholder="Catatan tambahan..." />
      </div>

      <p v-if="error" class="error-msg">{{ error }}</p>

      <button class="btn btn-primary btn-full submit-btn" :disabled="loading" @click="handleSubmit">
        {{ loading ? 'Menyimpan...' : '💾 Simpan Pengeluaran' }}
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

const categories = [
  { value: 'PARKING', label: 'Parkir', icon: '🅿️' },
  { value: 'TOLL', label: 'Tol', icon: '🛣️' },
  { value: 'ACCESSORIES', label: 'Aksesori', icon: '🎨' },
  { value: 'TAX', label: 'Pajak', icon: '📄' },
  { value: 'INSURANCE', label: 'Asuransi', icon: '🛡️' },
  { value: 'WASH', label: 'Cuci', icon: '🫧' },
  { value: 'OTHER', label: 'Lainnya', icon: '💰' },
]

const today = new Date().toISOString().split('T')[0]
const form = reactive({
  category: 'OTHER',
  title: '',
  amount: undefined as number | undefined,
  date: today,
  note: '',
})

async function handleSubmit() {
  if (!form.title || !form.amount) {
    error.value = 'Keterangan dan jumlah wajib diisi'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await api.post(`/motorcycles/${id.value}/expenses`, form)
    router.push(`/garage/${id.value}`)
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Gagal menyimpan'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.add-expense { padding-bottom: 40px; }
.page-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px; position: sticky; top: 0; z-index: 50;
  background: rgba(10,10,15,0.9); backdrop-filter: blur(16px);
}
.page-title { font-size: 18px; font-weight: 700; }
.px { padding: 0 16px; }
.form-body { display: flex; flex-direction: column; gap: 16px; padding-top: 8px; }
.row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.cat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.cat-btn {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 10px 4px; background: var(--bg-card2); border: 1px solid var(--border);
  border-radius: var(--radius-sm); cursor: pointer; color: var(--text-secondary);
  font-size: 10px; font-weight: 600; font-family: inherit; transition: all 0.15s;
}
.cat-btn span:first-child { font-size: 18px; }
.cat-btn.active { background: rgba(108,92,231,0.15); border-color: var(--accent); color: var(--accent-light); }

.error-msg { padding: 10px 14px; background: rgba(239,68,68,0.1); color: var(--red); border-radius: var(--radius-xs); font-size: 13px; }
.submit-btn { margin-top: 8px; height: 52px; font-size: 16px; }
</style>
