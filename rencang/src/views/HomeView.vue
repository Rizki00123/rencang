
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

import {
  getGroups,
  createGroup,
  submitApplication as saveApplication,
} from '../services/rencangService'

import { logoutUser } from '../services/auth'

const router = useRouter()

// ==============================
// DATA KELOMPOK CONTOH
// ==============================


const defaultGroups = [
  {
    id: 'demo-1',
    title: 'Website E-Commerce',
    category: 'Web Development',
    description:
      'Membangun website e-commerce dengan fitur katalog produk, keranjang belanja, dan pembayaran.',
    skills: ['Vue.js', 'JavaScript', 'UI/UX'],
    members: 3,
    capacity: 5,
    demo: true,
  },
  {
    id: 'demo-2',
    title: 'Aplikasi AI Chatbot',
    category: 'AI',
    description:
      'Mengembangkan chatbot berbasis AI untuk membantu menjawab pertanyaan pengguna.',
    skills: ['Python', 'Machine Learning', 'API'],
    members: 2,
    capacity: 4,
    demo: true,
  },
]


// ==============================
// STATE
// ==============================

const groups = ref([])
const isLoading = ref(false)
const isCreating = ref(false)
const isSubmitting = ref(false)

const searchQuery = ref('')
const selectedCategory = ref('Semua')

const showCreateModal = ref(false)
const showDetailModal = ref(false)
const showJoinModal = ref(false)

const selectedGroup = ref(null)

const notification = ref({
  show: false,
  message: '',
  type: 'success',
})

const createForm = ref({
  title: '',
  category: 'Web Development',
  description: '',
  skills: '',
  capacity: 5,
})

const applicationForm = ref({
  skills: '',
  motivation: '',
})

// ==============================
// NOTIFICATION
// ==============================

function showNotification(message, type = 'success') {
  notification.value = {
    show: true,
    message,
    type,
  }

  setTimeout(() => {
    notification.value.show = false
  }, 3500)
}

// ==============================
// LOAD GROUPS FROM SUPABASE
// ==============================

async function refreshGroups() {
  isLoading.value = true

  try {
    const result = await getGroups()
    groups.value = Array.isArray(result) ? result : []
  } catch (error) {
    console.error('Gagal mengambil kelompok:', error)

    showNotification(
      error.message || 'Gagal mengambil data kelompok.',
      'error',
    )
  } finally {
    isLoading.value = false
  }
}

// ==============================
// DISPLAY GROUPS
// ==============================

const displayedGroups = computed(() => {
  const allGroups = [...defaultGroups, ...groups.value]

  return allGroups.filter((group) => {
    const keyword = searchQuery.value.toLowerCase().trim()

    const matchesSearch =
      !keyword ||
      group.title?.toLowerCase().includes(keyword) ||
      group.description?.toLowerCase().includes(keyword) ||
      group.skills?.some((skill) =>
        skill.toLowerCase().includes(keyword),
      )

    const matchesCategory =
      selectedCategory.value === 'Semua' ||
      group.category === selectedCategory.value

    return matchesSearch && matchesCategory
  })
})

// ==============================
// MEMBER COUNT
// ==============================

function getMemberCount(group) {
  if (Array.isArray(group.members)) {
    return group.members.length
  }

  return Number(group.members) || 0
}

// ==============================
// GROUP STATUS
// ==============================

function getGroupStatus(group) {
  const memberCount = getMemberCount(group)

  if (memberCount >= group.capacity) {
    return 'Penuh'
  }

  return 'Tersedia'
}

// ==============================
// CREATE GROUP
// ==============================

async function submitCreateGroup() {
  const title = createForm.value.title.trim()
  const description = createForm.value.description.trim()

  const skills = createForm.value.skills
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean)

  const capacity = Number(createForm.value.capacity)

  if (!title || !description || skills.length === 0) {
    showNotification(
      'Lengkapi nama, deskripsi, dan keahlian kelompok.',
      'error',
    )
    return
  }

  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 20) {
    showNotification(
      'Kapasitas kelompok harus antara 2 sampai 20 orang.',
      'error',
    )
    return
  }

  isCreating.value = true

  try {
    await createGroup({
      title,
      category: createForm.value.category,
      description,
      skills,
      capacity,
    })

    // Reset form
    createForm.value = {
      title: '',
      category: 'Web Development',
      description: '',
      skills: '',
      capacity: 5,
    }

    showCreateModal.value = false

    showNotification('Kelompok berhasil dibuat.')

    await refreshGroups()
  } catch (error) {
    console.error('Gagal membuat kelompok:', error)

    showNotification(
      error.message || 'Gagal membuat kelompok.',
      'error',
    )
  } finally {
    isCreating.value = false
  }
}

// ==============================
// GROUP DETAIL
// ==============================

function handleGroupAction(group) {
  if (group.demo) {
    showNotification(
      'Kelompok ini merupakan data contoh.',
      'error',
    )
    return
  }

  selectedGroup.value = group
  showDetailModal.value = true
}

// ==============================
// OPEN JOIN FORM
// ==============================

function openJoinModal(group) {
  if (group.demo) {
    showNotification(
      'Kelompok contoh tidak dapat menerima anggota.',
      'error',
    )
    return
  }

  if (getMemberCount(group) >= group.capacity) {
    showNotification(
      'Kelompok ini sudah mencapai kapasitas maksimal.',
      'error',
    )
    return
  }

  selectedGroup.value = group

  applicationForm.value = {
    skills: '',
    motivation: '',
  }

  showDetailModal.value = false
  showJoinModal.value = true
}

// ==============================
// SUBMIT APPLICATION
// ==============================

async function submitApplication() {
  if (!selectedGroup.value) return

  const skills = applicationForm.value.skills.trim()
  const motivation = applicationForm.value.motivation.trim()

  if (!skills || !motivation) {
    showNotification(
      'Lengkapi keahlian dan alasan bergabung.',
      'error',
    )
    return
  }

  isSubmitting.value = true

  try {
    await saveApplication(selectedGroup.value.id, {
      skills,
      motivation,
    })

    showJoinModal.value = false

    applicationForm.value = {
      skills: '',
      motivation: '',
    }

    showNotification(
      'Permintaan bergabung berhasil dikirim.',
    )
  } catch (error) {
    console.error('Gagal mengirim permintaan:', error)

    showNotification(
      error.message || 'Gagal mengirim permintaan bergabung.',
      'error',
    )
  } finally {
    isSubmitting.value = false
  }
}

// ==============================
// LOGOUT
// ==============================

async function handleLogout() {
  try {
    await logoutUser()
    router.push('/login')
  } catch (error) {
    console.error('Gagal logout:', error)

    showNotification('Gagal keluar dari akun.', 'error')
  }
}

// ==============================
// INITIALIZATION
// ==============================

onMounted(() => {
  refreshGroups()
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">

   <!-- NAVBAR -->
    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <RouterLink to="/home" class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">
            R
          </div>

          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-900">
              RENCANG
            </h1>
            <p class="text-xs text-slate-500">
              Temukan Teman, Wujudkan Karya
            </p>
          </div>
        </RouterLink>

        <nav class="flex items-center gap-3">
          <RouterLink
            to="/my-groups"
            class="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 sm:block"
          >
            Kelompok Saya
          </RouterLink>

          <RouterLink
            to="/profile"
            class="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 sm:block"
          >
            Profil
          </RouterLink>

          <button
            @click="handleLogout"
            class="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
          >
            Logout
          </button>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

      <!-- HERO -->
      <section
        class="mb-10 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 to-violet-600 px-6 py-10 text-white sm:px-10 sm:py-14"
      >
        <div class="max-w-2xl">
          <span
            class="mb-4 inline-block rounded-full bg-white/15 px-4 py-1 text-sm font-medium"
          >
            Temukan Partner Proyekmu
          </span>

          <h1
            class="mb-4 text-3xl font-bold leading-tight sm:text-5xl"
          >
            Bangun Proyek Hebat Bersama Rencang
          </h1>

          <p class="mb-7 max-w-xl text-sm leading-relaxed text-indigo-100 sm:text-base">
            Temukan teman satu minat, bentuk kelompok, dan
            kembangkan kemampuanmu melalui proyek kolaboratif.
          </p>

          <button
            @click="showCreateModal = true"
            class="rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
          >
            + Buat Kelompok
          </button>
        </div>
      </section>

      <!-- SECTION TITLE -->
      <section id="kelompok" class="mb-6">
        <div
          class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
        >
          <div>
            <h2 class="text-2xl font-bold text-slate-900">
              Jelajahi Kelompok
            </h2>

            <p class="mt-1 text-sm text-slate-500">
              Temukan kelompok yang sesuai dengan minat dan keahlianmu.
            </p>
          </div>

          <button
            @click="showCreateModal = true"
            class="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Buat Kelompok
          </button>
        </div>
      </section>

      <!-- SEARCH AND FILTER -->
      <section class="mb-8">
        <div class="flex flex-col gap-3 md:flex-row">

          <div class="relative flex-1">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari nama kelompok, keahlian, atau deskripsi..."
              class="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <select
            v-model="selectedCategory"
            class="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
          >
            <option>Semua</option>
            <option>Web Development</option>
            <option>AI</option>
            <option>UI/UX</option>
          </select>

        </div>
      </section>

      <!-- LOADING -->
      <div
        v-if="isLoading"
        class="py-16 text-center text-slate-500"
      >
        <div
          class="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"
        ></div>

        Memuat data kelompok...
      </div>

      <!-- GROUP LIST -->
      <section
        v-else
        class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
      >

        <article
          v-for="group in displayedGroups"
          :key="group.id"
          class="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
        >

          <div class="mb-4 flex items-start justify-between gap-3">
            <span
              class="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
            >
              {{ group.category }}
            </span>

            <span
              class="rounded-full px-3 py-1 text-xs font-semibold"
              :class="
                getGroupStatus(group) === 'Penuh'
                  ? 'bg-red-50 text-red-600'
                  : 'bg-green-50 text-green-700'
              "
            >
              {{ getGroupStatus(group) }}
            </span>
          </div>

          <h3 class="mb-2 text-lg font-bold text-slate-900">
            {{ group.title }}
          </h3>

          <p class="mb-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {{ group.description }}
          </p>

          <div class="mb-4">
            <p class="mb-2 text-xs font-semibold text-slate-500">
              KEAHLIAN YANG DIBUTUHKAN
            </p>

            <div class="flex flex-wrap gap-2">
              <span
                v-for="skill in group.skills"
                :key="skill"
                class="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
              >
                {{ skill }}
              </span>
            </div>
          </div>

          <div
            class="mt-auto flex items-center justify-between border-t border-slate-100 pt-4"
          >
            <div class="text-sm text-slate-500">
              <span class="font-semibold text-slate-800">
                {{ getMemberCount(group) }}/{{ group.capacity }}
              </span>
              anggota
            </div>

            <button
              @click="handleGroupAction(group)"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Lihat Detail
            </button>
          </div>

        </article>

      </section>

      <!-- EMPTY STATE -->
      <div
        v-if="!isLoading && displayedGroups.length === 0"
        class="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center"
      >
        <div class="mb-3 text-4xl">🔎</div>

        <h3 class="font-semibold text-slate-800">
          Kelompok tidak ditemukan
        </h3>

        <p class="mt-1 text-sm text-slate-500">
          Coba gunakan kata kunci atau kategori lainnya.
        </p>
      </div>

    </main>

    <!-- CREATE GROUP MODAL -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      @click.self="showCreateModal = false"
    >
      <div
        class="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >

        <div class="mb-6 flex items-center justify-between">
          <h2 class="text-xl font-bold text-slate-900">
            Buat Kelompok Baru
          </h2>

          <button
            @click="showCreateModal = false"
            class="text-2xl text-slate-400 hover:text-slate-700"
          >
            &times;
          </button>
        </div>

        <form
          @submit.prevent="submitCreateGroup"
          class="space-y-4"
        >

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Nama Kelompok
            </label>

            <input
              v-model="createForm.title"
              type="text"
              required
              maxlength="100"
              placeholder="Contoh: Website E-Commerce"
              class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Kategori
            </label>

            <select
              v-model="createForm.category"
              class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option>Web Development</option>
              <option>AI</option>
              <option>UI/UX</option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Deskripsi Proyek
            </label>

            <textarea
              v-model="createForm.description"
              required
              rows="3"
              maxlength="1000"
              placeholder="Jelaskan tujuan dan gambaran proyek..."
              class="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Keahlian yang Dibutuhkan
            </label>

            <input
              v-model="createForm.skills"
              type="text"
              required
              placeholder="Contoh: Vue.js, JavaScript, Figma"
              class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <p class="mt-1 text-xs text-slate-400">
              Pisahkan setiap keahlian dengan tanda koma.
            </p>
          </div>

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Kapasitas Anggota
            </label>

            <input
              v-model.number="createForm.capacity"
              type="number"
              min="2"
              max="20"
              required
              class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div class="flex gap-3 pt-3">
            <button
              type="button"
              @click="showCreateModal = false"
              class="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="isCreating"
              class="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ isCreating ? 'Menyimpan...' : 'Buat Kelompok' }}
            </button>
          </div>

        </form>
      </div>
    </div>

    <!-- GROUP DETAIL MODAL -->
    <div
      v-if="showDetailModal && selectedGroup"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      @click.self="showDetailModal = false"
    >
      <div
        class="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >

        <div class="mb-5 flex items-center justify-between">
          <h2 class="text-xl font-bold text-slate-900">
            Detail Kelompok
          </h2>

          <button
            @click="showDetailModal = false"
            class="text-2xl text-slate-400 hover:text-slate-700"
          >
            &times;
          </button>
        </div>

        <span
          class="inline-block rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
        >
          {{ selectedGroup.category }}
        </span>

        <h3 class="mt-3 text-2xl font-bold text-slate-900">
          {{ selectedGroup.title }}
        </h3>

        <p class="mt-3 text-sm leading-relaxed text-slate-600">
          {{ selectedGroup.description }}
        </p>

        <div class="mt-6">
          <h4 class="mb-2 text-sm font-bold text-slate-800">
            Keahlian yang Dibutuhkan
          </h4>

          <div class="flex flex-wrap gap-2">
            <span
              v-for="skill in selectedGroup.skills"
              :key="skill"
              class="rounded-md bg-slate-100 px-3 py-1.5 text-xs text-slate-600"
            >
              {{ skill }}
            </span>
          </div>
        </div>

        <div class="mt-5 rounded-xl bg-slate-50 p-4">
          <p class="text-sm text-slate-600">
            Jumlah anggota
          </p>

          <p class="mt-1 text-lg font-bold text-slate-900">
            {{ getMemberCount(selectedGroup) }}
            / {{ selectedGroup.capacity }} orang
          </p>
        </div>

        <div class="mt-6 flex gap-3">
          <button
            @click="showDetailModal = false"
            class="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Tutup
          </button>

          <button
            @click="openJoinModal(selectedGroup)"
            :disabled="getMemberCount(selectedGroup) >= selectedGroup.capacity"
            class="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Ajukan Bergabung
          </button>
        </div>

      </div>
    </div>

    <!-- JOIN APPLICATION MODAL -->
    <div
      v-if="showJoinModal && selectedGroup"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
      @click.self="showJoinModal = false"
    >
      <div
        class="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >

        <div class="mb-5 flex items-center justify-between">
          <h2 class="text-xl font-bold text-slate-900">
            Ajukan Bergabung
          </h2>

          <button
            @click="showJoinModal = false"
            class="text-2xl text-slate-400 hover:text-slate-700"
          >
            &times;
          </button>
        </div>

        <div class="mb-5 rounded-xl bg-indigo-50 p-4">
          <p class="text-xs font-medium text-indigo-600">
            Kelompok yang dipilih
          </p>

          <h3 class="mt-1 font-bold text-indigo-900">
            {{ selectedGroup.title }}
          </h3>
        </div>

        <form
          @submit.prevent="submitApplication"
          class="space-y-4"
        >

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Keahlian yang Kamu Miliki
            </label>

            <textarea
              v-model="applicationForm.skills"
              required
              rows="3"
              maxlength="1000"
              placeholder="Jelaskan keahlian yang kamu miliki..."
              class="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div>
            <label class="mb-1 block text-sm font-semibold">
              Alasan Ingin Bergabung
            </label>

            <textarea
              v-model="applicationForm.motivation"
              required
              rows="4"
              maxlength="1500"
              placeholder="Ceritakan alasan dan kontribusi yang ingin kamu berikan..."
              class="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div class="flex gap-3 pt-3">
            <button
              type="button"
              @click="showJoinModal = false"
              class="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              :disabled="isSubmitting"
              class="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ isSubmitting ? 'Mengirim...' : 'Kirim Pengajuan' }}
            </button>
          </div>

        </form>
      </div>
    </div>

    <!-- NOTIFICATION -->
    <div
      v-if="notification.show"
      class="fixed bottom-5 right-5 z-[60] max-w-sm rounded-xl px-5 py-4 text-sm font-medium text-white shadow-lg"
      :class="
        notification.type === 'error'
          ? 'bg-red-600'
          : 'bg-green-600'
      "
    >
      {{ notification.message }}
    </div>

  </div>
</template>
