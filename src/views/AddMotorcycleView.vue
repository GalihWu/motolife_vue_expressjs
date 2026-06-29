<template>
  <div class="add-moto">
    <div class="page-header">
      <button class="btn btn-ghost" @click="router.back()">← Kembali</button>
      <h1 class="page-title">Tambah Motor</h1>
    </div>

    <div class="form-body px">
      <div class="input-group">
        <label class="input-label">Merek *</label>
        <select v-model="form.brand" class="input">
          <option value="">Pilih merek</option>
          <option v-for="b in brands" :key="b" :value="b">{{ b }}</option>
        </select>
      </div>

      <div class="input-group">
        <label class="input-label">Model *</label>
        <input v-model="form.model" class="input" placeholder="Contoh: Vario 160, NMAX, CBR150R" />
      </div>

      <div class="input-group">
        <label class="input-label">Nama Panggilan</label>
        <input v-model="form.nickname" class="input" placeholder="Contoh: Vario Harian" />
      </div>

      <div class="row-2">
        <div class="input-group">
          <label class="input-label">Tahun *</label>
          <select v-model.number="form.year" class="input">
            <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
          </select>
        </div>
        <div class="input-group">
          <label class="input-label">CC Mesin</label>
          <input v-model.number="form.engineCC" type="number" class="input" placeholder="150" />
        </div>
      </div>

      <div class="input-group">
        <label class="input-label">Nomor Polisi *</label>
        <input v-model="form.licensePlate" class="input" placeholder="B 1234 ABC" style="text-transform:uppercase" />
      </div>

      <div class="input-group">
        <label class="input-label">Warna</label>
        <input v-model="form.color" class="input" placeholder="Hitam, Merah, Putih..." />
      </div>

      <div class="input-group">
        <label class="input-label">Odometer Saat Ini (km)</label>
        <input v-model.number="form.currentKm" type="number" class="input" placeholder="0" />
      </div>

      <div class="input-group">
        <label class="input-label">Tanggal Beli</label>
        <input v-model="form.purchaseDate" type="date" class="input" />
      </div>

      <div class="input-group">
        <label class="input-label">No. Rangka</label>
        <input v-model="form.chassisNo" class="input" placeholder="MH1JFB..." />
      </div>

      <p v-if="error" class="error-msg">{{ error }}</p>

      <button class="btn btn-primary btn-full submit-btn" :disabled="loading" @click="handleSubmit">
        {{ loading ? 'Menyimpan...' : '🏍️ Tambah Motor' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useMotorcycleStore } from '@/stores/dashboard'

const store = useMotorcycleStore()
const router = useRouter()
const loading = ref(false)
const error = ref('')

const brands = ['Honda', 'Yamaha', 'Kawasaki', 'Suzuki', 'TVS', 'Royal Enfield', 'Ducati', 'BMW', 'Lainnya']
const currentYear = new Date().getFullYear()
const years = Array.from({ length: 20 }, (_, i) => currentYear - i)

const form = reactive({
  brand: '',
  model: '',
  nickname: '',
  year: currentYear,
  engineCC: undefined as number | undefined,
  licensePlate: '',
  color: '',
  currentKm: 0,
  purchaseDate: '',
  chassisNo: '',
})

async function handleSubmit() {
  if (!form.brand || !form.model || !form.licensePlate) {
    error.value = 'Merek, model, dan nomor polisi wajib diisi'
    return
  }
  loading.value = true
  error.value = ''
  try {
    const moto = await store.create({
      ...form,
      licensePlate: form.licensePlate.toUpperCase(),
      engineCC: form.engineCC || undefined,
      purchaseDate: form.purchaseDate || undefined,
      chassisNo: form.chassisNo || undefined,
    })
    router.push(`/garage/${moto.id}`)
  } catch (e: any) {
    error.value = e.response?.data?.error || 'Gagal menyimpan'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.add-moto { padding-bottom: 40px; }

.page-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px;
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(10,10,15,0.9);
  backdrop-filter: blur(16px);
}

.page-title { font-size: 18px; font-weight: 700; }
.px { padding: 0 16px; }

.form-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 8px;
}

.row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.error-msg {
  padding: 10px 14px;
  background: rgba(239,68,68,0.1);
  color: var(--red);
  border-radius: var(--radius-xs);
  font-size: 13px;
}

.submit-btn { margin-top: 8px; height: 52px; font-size: 16px; }
</style>
