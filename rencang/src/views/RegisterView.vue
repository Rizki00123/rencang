
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { registerUser } from '../services/auth'

const router = useRouter()

// Form state
const fullName = ref('')
const email = ref('')
const password = ref('')
const confirmPassword = ref('')

// UI state
const showPassword = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const isLoading = ref(false)

// ==========================================
// HANDLE REGISTER
// ==========================================

async function handleRegister() {
  if (isLoading.value) return

  errorMessage.value = ''
  successMessage.value = ''

  // Validasi nama
  if (!fullName.value.trim()) {
    errorMessage.value = 'Nama lengkap wajib diisi.'
    return
  }

  // Validasi email
  if (!email.value.trim()) {
    errorMessage.value = 'Email wajib diisi.'
    return
  }

  // Validasi password
  if (!password.value) {
    errorMessage.value = 'Password wajib diisi.'
    return
  }

  if (password.value.length < 8) {
    errorMessage.value = 'Password minimal 8 karakter.'
    return
  }

  // Validasi konfirmasi password
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Konfirmasi password tidak cocok.'
    return
  }

  isLoading.value = true

  try {
    // Registrasi melalui auth.js
    const data = await registerUser({
      fullName: fullName.value,
      email: email.value,
      password: password.value,
    })

    // Jika Supabase langsung memberikan session
    if (data.session) {
      await router.replace('/home')
      return
    }

    // Jika membutuhkan verifikasi email
    successMessage.value =
      'Pendaftaran berhasil. Silakan periksa Gmail untuk melakukan verifikasi akun sebelum login.'

    // Kosongkan form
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

      <!-- HEADER -->
      <div class="mb-8 text-center">
        <h1 class="text-3xl font-extrabold text-blue-700">
          RENCANG
        </h1>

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

      <!-- REGISTER FORM -->
      <form @submit.prevent="handleRegister" class="space-y-4">

        <!-- FULL NAME -->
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
            :disabled="isLoading"
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          />
        </div>

        <!-- EMAIL -->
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
            :disabled="isLoading"
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          />
        </div>

        <!-- PASSWORD -->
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
            :disabled="isLoading"
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          />
        </div>

        <!-- CONFIRM PASSWORD -->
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
            :disabled="isLoading"
            class="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-100"
          />
        </div>

        <!-- SHOW PASSWORD -->
        <label class="flex items-center gap-2 text-sm text-gray-600">
          <input
            v-model="showPassword"
            type="checkbox"
            :disabled="isLoading"
            class="h-4 w-4 accent-blue-600"
          />

          Tampilkan password
        </label>

        <!-- ERROR MESSAGE -->
        <p
          v-if="errorMessage"
          role="alert"
          aria-live="polite"
          class="rounded-lg bg-red-50 p-3 text-sm text-red-600"
        >
          {{ errorMessage }}
        </p>

        <!-- SUCCESS MESSAGE -->
        <p
          v-if="successMessage"
          role="status"
          aria-live="polite"
          class="rounded-lg bg-green-50 p-3 text-sm text-green-700"
        >
          {{ successMessage }}
        </p>

        <!-- REGISTER BUTTON -->
        <button
          type="submit"
          :disabled="isLoading"
          class="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang' }}
        </button>

      </form>

      <!-- LOGIN LINK -->
      <p class="mt-7 text-center text-sm text-gray-600">
        Sudah punya akun?

        <RouterLink
          to="/login"
          class="font-semibold text-blue-600 hover:underline"
        >
          Masuk
        </RouterLink>
      </p>

      <!-- BACK TO HOME -->
      <div class="mt-5 text-center">
        <RouterLink
          to="/"
          class="text-sm text-gray-500 hover:text-blue-600"
        >
          ← Kembali ke Beranda
        </RouterLink>
      </div>

    </div>
  </main>
</template>
