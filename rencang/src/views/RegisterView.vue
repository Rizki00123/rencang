
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { registerUser } from '../services/auth'

const router = useRouter()

const fullName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const isLoading = ref(false)

async function handleRegister() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!fullName.value.trim()) {
    errorMessage.value = 'Nama lengkap wajib diisi.'
    return
  }

  const cleanEmail = email.value.trim().toLowerCase()

  if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(cleanEmail)) {
    errorMessage.value = 'Gunakan alamat Gmail yang valid.'
    return
  }

  if (password.value.length < 8) {
    errorMessage.value = 'Password minimal 8 karakter.'
    return
  }

  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi password tidak cocok.'
    return
  }

  isLoading.value = true

  try {
    const data = await registerUser({
      fullName: fullName.value,
      email: cleanEmail,
      password: password.value,
    })

    if (data.session) {
      await router.replace('/home')
      return
    }

    successMessage.value =
      'Pendaftaran berhasil. Silakan periksa Gmail untuk melakukan verifikasi akun sebelum login.'

    fullName.value = ''
    email.value = ''
    password.value = ''
    confirmPassword.value = ''
  } catch (error) {
    errorMessage.value =
      error.message || 'Pendaftaran gagal. Silakan coba kembali.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <main class="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
      <div class="mb-8 text-center">
        <h1 class="text-3xl font-extrabold text-blue-700">RENCANG</h1>
        <p class="mt-2 text-sm text-gray-500">
          Temukan Teman, Wujudkan Karya
        </p>
        <h2 class="mt-7 text-xl font-bold text-gray-800">
          Buat Akun Baru
        </h2>
        <p class="mt-2 text-sm text-gray-500">
          Mulai temukan teman kolaborasimu.
        </p>
      </div>

      <form @submit.prevent="handleRegister" class="space-y-4">
        <div>
          <label class="mb-2 block text-sm font-semibold text-gray-700">
            Nama Lengkap
          </label>
          <input
            v-model="fullName"
            type="text"
            placeholder="Masukkan nama lengkap"
            autocomplete="name"
            required
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label class="mb-2 block text-sm font-semibold text-gray-700">
            Alamat Gmail
          </label>
          <input
            v-model="email"
            type="email"
            placeholder="nama@gmail.com"
            autocomplete="email"
            required
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label class="mb-2 block text-sm font-semibold text-gray-700">
            Password
          </label>
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Minimal 8 karakter"
            autocomplete="new-password"
            required
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label class="mb-2 block text-sm font-semibold text-gray-700">
            Konfirmasi Password
          </label>
          <input
            v-model="confirmPassword"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Ulangi password"
            autocomplete="new-password"
            required
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <label class="flex items-center gap-2 text-sm text-gray-600">
          <input v-model="showPassword" type="checkbox" />
          Tampilkan password
        </label>

        <p v-if="errorMessage" class="text-sm text-red-600">
          {{ errorMessage }}
        </p>

        <p v-if="successMessage" class="text-sm text-green-700">
          {{ successMessage }}
        </p>

        <button
          type="submit"
          :disabled="isLoading"
          class="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang' }}
        </button>
      </form>

      <p class="mt-7 text-center text-sm text-gray-600">
        Sudah punya akun?
        <RouterLink to="/login" class="font-semibold text-blue-600 hover:underline">
          Masuk
        </RouterLink>
      </p>

      <div class="mt-5 text-center">
        <RouterLink to="/" class="text-sm text-gray-500 hover:text-blue-600">
          ← Kembali ke Beranda
        </RouterLink>
      </div>
    </div>
  </main>
</template>
