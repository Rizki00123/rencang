
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { loginUser } from '../services/auth'

const router = useRouter()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const errorMessage = ref('')
const isLoading = ref(false)

async function handleLogin() {
  errorMessage.value = ''

  const cleanEmail = email.value.trim().toLowerCase()

  if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(cleanEmail)) {
    errorMessage.value = 'Gunakan alamat Gmail yang valid.'
    return
  }

  if (!password.value) {
    errorMessage.value = 'Password wajib diisi.'
    return
  }

  isLoading.value = true

  try {
    await loginUser({
      email: cleanEmail,
      password: password.value,
    })

    await router.replace('/home')
  } catch (error) {
    errorMessage.value =
      error.message || 'Login gagal. Periksa kembali email dan password.'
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
          Selamat Datang Kembali!
        </h2>
        <p class="mt-2 text-sm text-gray-500">
          Masuk untuk melanjutkan kolaborasimu.
        </p>
      </div>

      <form @submit.prevent="handleLogin" class="space-y-5">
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
          <div class="flex rounded-xl border border-gray-300 focus-within:border-blue-500">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              placeholder="Masukkan password"
              autocomplete="current-password"
              required
              class="min-w-0 flex-1 rounded-xl px-4 py-3 outline-none"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="px-4 text-sm font-medium text-blue-600"
            >
              {{ showPassword ? 'Sembunyikan' : 'Lihat' }}
            </button>
          </div>
        </div>

        <p v-if="errorMessage" class="text-sm text-red-600">
          {{ errorMessage }}
        </p>

        <button
          type="submit"
          :disabled="isLoading"
          class="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {{ isLoading ? 'Memproses...' : 'Masuk' }}
        </button>
      </form>

      <p class="mt-7 text-center text-sm text-gray-600">
        Belum punya akun?
        <RouterLink to="/register" class="font-semibold text-blue-600 hover:underline">
          Daftar Sekarang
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
