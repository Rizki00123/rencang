<script setup>
// ref untuk data yang bisa berubah, onMounted untuk jalan saat halaman dibuka
import { ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { getMyProfile, updateMyProfile, logoutUser } from '../services/auth'

const router = useRouter()

// data profil dari Supabase
const profile = ref(null)

// isi kolom nama di form
const fullName = ref('')

// status halaman: lagi loading, lagi simpan, pesan error/sukses
const isLoading = ref(true)
const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

// ambil profil waktu halaman dibuka
async function loadProfile() {
  isLoading.value = true
  errorMessage.value = ''

  try {
    profile.value = await getMyProfile()
    fullName.value = profile.value.full_name
  } catch (error) {
    console.error('Gagal memuat profil:', error)
    errorMessage.value = 'Gagal memuat profil.'
  } finally {
    isLoading.value = false
  }
}

// simpan nama baru ke tabel profiles
async function handleSave() {
  errorMessage.value = ''
  successMessage.value = ''
  isSaving.value = true

  try {
    profile.value = await updateMyProfile({ fullName: fullName.value })
    fullName.value = profile.value.full_name
    successMessage.value = 'Profil berhasil disimpan.'
  } catch (error) {
    errorMessage.value = error.message || 'Gagal menyimpan profil.'
  } finally {
    isSaving.value = false
  }
}

// keluar dari akun lalu kembali ke halaman login
async function handleLogout() {
  try {
    await logoutUser()
    router.replace('/login')
  } catch (error) {
    console.error('Gagal logout:', error)
    errorMessage.value = 'Logout gagal, coba lagi.'
  }
}

// ubah tanggal jadi format Indonesia, contoh: 13 Desember 2026
function formatDate(date) {
  if (!date) return '-'

  return new Date(date).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

onMounted(loadProfile)
</script>

<template>
  <main class="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
      <div class="mb-8 text-center">
        <h1 class="text-3xl font-extrabold text-blue-700">RENCANG</h1>
        <h2 class="mt-5 text-xl font-bold text-gray-800">Profil Saya</h2>
      </div>

      <!-- tampil saat data masih diambil -->
      <p v-if="isLoading" class="text-center text-sm text-gray-500">
        Memuat profil...
      </p>

      <!-- tampil kalau profil berhasil diambil -->
      <form v-else-if="profile" @submit.prevent="handleSave" class="space-y-5">
        <div>
          <label class="mb-2 block text-sm font-semibold text-gray-700">
            Nama Lengkap
          </label>
          <input
            v-model="fullName"
            type="text"
            required
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label class="mb-2 block text-sm font-semibold text-gray-700">
            Alamat Gmail
          </label>
          <!-- email gak bisa diubah dari sini -->
          <input
            :value="profile.email"
            type="email"
            disabled
            class="w-full rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 text-gray-500"
          />
        </div>

        <p class="text-sm text-gray-500">
          Bergabung sejak {{ formatDate(profile.created_at) }}
        </p>

        <p v-if="errorMessage" class="text-sm text-red-600">{{ errorMessage }}</p>
        <p v-if="successMessage" class="text-sm text-green-600">{{ successMessage }}</p>

        <button
          type="submit"
          :disabled="isSaving"
          class="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ isSaving ? 'Menyimpan...' : 'Simpan' }}
        </button>

        <button
          type="button"
          @click="handleLogout"
          class="w-full rounded-xl border border-red-200 py-3 font-semibold text-red-600 transition hover:bg-red-50"
        >
          Logout
        </button>
      </form>

      <!-- tampil kalau profil gagal diambil -->
      <p v-else class="text-center text-sm text-red-600">{{ errorMessage }}</p>

      <div class="mt-6 text-center">
        <RouterLink to="/home" class="text-sm text-gray-500 hover:text-blue-600">
          ← Kembali ke Beranda
        </RouterLink>
      </div>
    </div>
  </main>
</template>
