
<script setup>
import { computed, ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  getGroups,
  createGroup,
  submitApplication as saveApplication,
  isValidGmail,
} from '../utils/rencangStorage'

const defaultGroups = [
  {
    id: 1,
    title: 'Campus Connect',
    category: 'Web Development',
    description: 'Membangun platform digital untuk membantu mahasiswa terhubung dan berkolaborasi.',
    skills: ['Vue.js', 'Tailwind CSS', 'Node.js'],
    members: 3,
    capacity: 5,
    demo: true,
  },
  {
    id: 2,
    title: 'AI Study Buddy',
    category: 'Artificial Intelligence',
    description: 'Mengembangkan asisten belajar berbasis AI untuk membantu mahasiswa memahami materi.',
    skills: ['Python', 'Machine Learning', 'API'],
    members: 2,
    capacity: 4,
    demo: true,
  },
  {
    id: 3,
    title: 'DesignSpace',
    category: 'UI/UX Design',
    description: 'Membuat rancangan antarmuka aplikasi yang modern, intuitif, dan mudah digunakan.',
    skills: ['Figma', 'Prototyping', 'User Research'],
    members: 4,
    capacity: 5,
    demo: true,
  },
  {
    id: 4,
    title: 'DataInsight',
    category: 'Data Science',
    description: 'Mengolah dan menganalisis data untuk menghasilkan informasi yang bermanfaat.',
    skills: ['Python', 'Pandas', 'Data Visualization'],
    members: 2,
    capacity: 5,
    demo: true,
  },
  {
    id: 5,
    title: 'EcoTrack',
    category: 'Web Development',
    description: 'Membuat aplikasi web untuk membantu pengguna memantau kepedulian lingkungan.',
    skills: ['JavaScript', 'Vue.js', 'CSS'],
    members: 3,
    capacity: 6,
    demo: true,
  },
  {
    id: 6,
    title: 'Smart Vision',
    category: 'Artificial Intelligence',
    description: 'Mengembangkan sistem pengenalan objek menggunakan teknologi computer vision.',
    skills: ['Python', 'OpenCV', 'AI'],
    members: 4,
    capacity: 4,
    demo: true,
  },
]

const groups = ref([])
const searchQuery = ref('')
const activeCategory = ref('Semua')
const showCreateForm = ref(false)
const selectedGroup = ref(null)
const showJoinForm = ref(false)
const applicationSubmitted = ref(false)
const notification = ref('')

const router = useRouter()

function handleLogout() {
  const confirmed = window.confirm(
    'Apakah kamu yakin ingin keluar dari RENCANG?'
  )

  if (!confirmed) return

  router.push('/login')
}


const categories = [
  'Semua',
  'Web Development',
  'Artificial Intelligence',
  'UI/UX Design',
  'Data Science',
]

const newGroup = ref({
  title: '',
  category: 'Web Development',
  description: '',
  skills: '',
  capacity: 5,
  creatorName: '',
  creatorEmail: '',
})

const application = ref({
  name: '',
  email: '',
  skills: '',
  motivation: '',
})

function refreshGroups() {
  groups.value = getGroups()
}

function getMemberCount(group) {
  if (Array.isArray(group.members)) {
    return group.members.length
  }

  return Number(group.members) || 0
}

const displayedGroups = computed(() => {
  const createdGroups = groups.value.filter(
    group => !defaultGroups.some(
      demo => String(demo.id) === String(group.id),
    ),
  )

  return [...defaultGroups, ...createdGroups]
})

const filteredGroups = computed(() => {
  const query = searchQuery.value.toLowerCase().trim()

  return displayedGroups.value.filter(group => {
    const matchesCategory =
      activeCategory.value === 'Semua' ||
      group.category === activeCategory.value

    const matchesSearch =
      !query ||
      group.title.toLowerCase().includes(query) ||
      group.category.toLowerCase().includes(query) ||
      group.description.toLowerCase().includes(query) ||
      group.skills.some(skill => skill.toLowerCase().includes(query))

    return matchesCategory && matchesSearch
  })
})

function showNotification(message) {
  notification.value = message

  setTimeout(() => {
    notification.value = ''
  }, 3500)
}

function handleSearch() {
  document.getElementById('group-list')?.scrollIntoView({
    behavior: 'smooth',
  })
}

function handleCreateGroup() {
  showCreateForm.value = true
}

function closeCreateForm() {
  showCreateForm.value = false

  newGroup.value = {
    title: '',
    category: 'Web Development',
    description: '',
    skills: '',
    capacity: 5,
    creatorName: '',
    creatorEmail: '',
  }
}

function submitCreateGroup() {
  const title = newGroup.value.title.trim()
  const description = newGroup.value.description.trim()
  const skills = newGroup.value.skills
    .split(',')
    .map(skill => skill.trim())
    .filter(Boolean)

  const capacity = Number(newGroup.value.capacity)
  const creatorName = newGroup.value.creatorName.trim()
  const creatorEmail = newGroup.value.creatorEmail.trim().toLowerCase()

  if (!title || !description || !skills.length || !creatorName || !creatorEmail) {
    showNotification('Lengkapi seluruh informasi kelompok dan identitas pembuat.')
    return
  }

  if (!isValidGmail(creatorEmail)) {
    showNotification('Gunakan Gmail yang valid, misalnya nama@gmail.com.')
    return
  }

  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 20) {
    showNotification('Kapasitas anggota harus antara 2 sampai 20 orang.')
    return
  }

  try {
    createGroup(
      {
        title,
        category: newGroup.value.category,
        description,
        skills,
        capacity,
      },
      {
        name: creatorName,
        email: creatorEmail,
      },
    )

    refreshGroups()
    closeCreateForm()
    showNotification('Kelompok berhasil dibuat!')
  } catch (error) {
    showNotification(error.message || 'Gagal membuat kelompok.')
  }
}

function handleGroupAction(group) {
  if (group.demo) {
    showNotification('Kelompok ini merupakan data contoh.')
    return
  }

  refreshGroups()

  const latestGroup = groups.value.find(
    item => String(item.id) === String(group.id),
  )

  if (!latestGroup) {
    showNotification('Kelompok tidak ditemukan.')
    return
  }

  selectedGroup.value = latestGroup
  showJoinForm.value = false
  applicationSubmitted.value = false

  application.value = {
    name: '',
    email: '',
    skills: '',
    motivation: '',
  }
}

function closeGroupDetail() {
  selectedGroup.value = null
  showJoinForm.value = false
  applicationSubmitted.value = false
}

function openJoinForm() {
  if (!selectedGroup.value) return

  refreshGroups()

  const latestGroup = groups.value.find(
    item => String(item.id) === String(selectedGroup.value.id),
  )

  if (!latestGroup) {
    showNotification('Kelompok tidak ditemukan.')
    return
  }

  selectedGroup.value = latestGroup

  if (getMemberCount(latestGroup) >= latestGroup.capacity) {
    showNotification('Kelompok ini sudah penuh.')
    return
  }

  showJoinForm.value = true
}

function submitApplication() {
  if (!selectedGroup.value) return

  const name = application.value.name.trim()
  const email = application.value.email.trim().toLowerCase()
  const skills = application.value.skills.trim()
  const motivation = application.value.motivation.trim()

  if (!name || !email || !skills || !motivation) {
    showNotification('Lengkapi semua data pengajuan terlebih dahulu.')
    return
  }

  if (!isValidGmail(email)) {
    showNotification('Gunakan Gmail yang valid, misalnya nama@gmail.com.')
    return
  }

  try {
    saveApplication({
      groupId: selectedGroup.value.id,
      groupName: selectedGroup.value.title,
      name,
      email,
      skills,
      motivation,
    })

    applicationSubmitted.value = true
    showJoinForm.value = false

    showNotification('Pengajuan berhasil dikirim.')
  } catch (error) {
    showNotification(error.message || 'Gagal mengirim pengajuan.')
  }
}

onMounted(refreshGroups)
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">

    <!-- NOTIFICATION -->
    <div
      v-if="notification"
      class="fixed right-5 top-5 z-[100] rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl"
    >
      {{ notification }}
    </div>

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

          <button
            @click="handleCreateGroup"
            class="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Buat Kelompok
          </button>

          <button
            @click="handleLogout"
            class="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
          >
            Logout
          </button>
        </nav>
      </div>
    </header>

    <main>

      <!-- HERO -->
      <section class="bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600">
        <div class="mx-auto max-w-7xl px-5 py-20 text-center sm:py-24">
          <span class="inline-block rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-medium text-indigo-50">
            Platform Kolaborasi Mahasiswa
          </span>

          <h2 class="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            Temukan Teman,
            <span class="text-indigo-200">Wujudkan Karya.</span>
          </h2>

          <p class="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-indigo-100 sm:text-lg">
            Temukan kelompok proyek, bergabung dengan mahasiswa yang memiliki minat serupa,
            dan mulai wujudkan ide kreatif bersama.
          </p>

          <div class="mx-auto mt-9 flex max-w-xl flex-col gap-3 sm:flex-row">
            <input
              v-model="searchQuery"
              @keyup.enter="handleSearch"
              type="text"
              placeholder="Cari kelompok atau keahlian..."
              class="min-w-0 flex-1 rounded-xl border border-white/20 bg-white px-5 py-3.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-indigo-300/40"
            />

            <button
              @click="handleSearch"
              class="rounded-xl bg-slate-900 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Cari Kelompok
            </button>
          </div>
        </div>
      </section>

      <!-- CATEGORY -->
      <section class="mx-auto max-w-7xl px-5 pt-12">
        <div class="text-center">
          <h2 class="text-2xl font-bold text-slate-900">
            Jelajahi Kelompok
          </h2>
          <p class="mt-2 text-sm text-slate-500">
            Pilih bidang yang sesuai dengan minat dan kemampuanmu.
          </p>
        </div>

        <div class="mt-7 flex flex-wrap justify-center gap-2">
          <button
            v-for="category in categories"
            :key="category"
            @click="activeCategory = category"
            class="rounded-full border px-5 py-2.5 text-sm font-semibold transition"
            :class="activeCategory === category
              ? 'border-indigo-600 bg-indigo-600 text-white'
              : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600'"
          >
            {{ category }}
          </button>
        </div>
      </section>

      <!-- GROUP LIST -->
      <section id="group-list" class="mx-auto max-w-7xl px-5 py-12">
        <div class="mb-6 flex items-center justify-between gap-4">
          <div>
            <h3 class="text-xl font-bold text-slate-900">
              Kelompok Tersedia
            </h3>
            <p class="mt-1 text-sm text-slate-500">
              {{ filteredGroups.length }} kelompok ditemukan
            </p>
          </div>

          <button
            @click="handleCreateGroup"
            class="rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            + Buat Kelompok
          </button>
        </div>

        <div
          v-if="filteredGroups.length"
          class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <article
            v-for="group in filteredGroups"
            :key="group.id"
            class="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div class="flex items-start justify-between gap-3">
              <span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {{ group.category }}
              </span>

              <span
                v-if="getMemberCount(group) >= group.capacity"
                class="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600"
              >
                Penuh
              </span>

              <span
                v-else
                class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
              >
                Menerima Anggota
              </span>
            </div>

            <h4 class="mt-5 text-lg font-bold text-slate-900">
              {{ group.title }}
            </h4>

            <p class="mt-2 min-h-12 text-sm leading-relaxed text-slate-500">
              {{ group.description }}
            </p>

            <div class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="skill in group.skills"
                :key="skill"
                class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                {{ skill }}
              </span>
            </div>

            <div class="mt-5 border-t border-slate-100 pt-4">
              <div class="mb-4 flex items-center justify-between text-sm">
                <span class="text-slate-500">
                  Anggota kelompok
                </span>

                <span class="font-semibold text-slate-700">
                  {{ getMemberCount(group) }}/{{ group.capacity }}
                </span>
              </div>

              <div class="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full rounded-full bg-indigo-600 transition-all"
                  :style="{ width: `${Math.min((getMemberCount(group) / group.capacity) * 100, 100)}%` }"
                ></div>
              </div>
            </div>

            <button
              @click="handleGroupAction(group)"
              class="mt-5 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Lihat Kelompok
            </button>
          </article>
        </div>

        <div
          v-else
          class="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center"
        >
          <div class="text-4xl">🔎</div>

          <h4 class="mt-4 font-bold text-slate-800">
            Kelompok tidak ditemukan
          </h4>

          <p class="mt-2 text-sm text-slate-500">
            Coba gunakan kata kunci atau kategori lainnya.
          </p>

          <button
            @click="searchQuery = ''; activeCategory = 'Semua'"
            class="mt-5 text-sm font-semibold text-indigo-600 hover:underline"
          >
            Reset pencarian
          </button>
        </div>
      </section>

      <!-- CALL TO ACTION -->
      <section class="mx-5 mb-16 rounded-3xl bg-indigo-50 sm:mx-auto sm:max-w-7xl">
        <div class="px-6 py-12 text-center sm:px-12">
          <h2 class="text-2xl font-bold text-slate-900">
            Belum menemukan kelompok yang sesuai?
          </h2>

          <p class="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
            Buat kelompok sendiri dan ajak mahasiswa lain untuk berkolaborasi
            mengembangkan ide proyek bersama.
          </p>

          <button
            @click="handleCreateGroup"
            class="mt-6 rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
          >
            Buat Kelompok Sekarang
          </button>
        </div>
      </section>
    </main>

    <!-- FOOTER -->
    <footer class="border-t border-slate-200 bg-white">
      <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-7 text-center sm:flex-row sm:text-left">
        <div>
          <p class="font-bold text-slate-900">RENCANG</p>
          <p class="mt-1 text-xs text-slate-500">
            Temukan Teman, Wujudkan Karya.
          </p>
        </div>

        <p class="text-xs text-slate-400">
          © 2026 RENCANG. Platform Kolaborasi Mahasiswa.
        </p>
      </div>
    </footer>

    <!-- CREATE GROUP MODAL -->
    <div
      v-if="showCreateForm"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      @click.self="closeCreateForm"
    >
      <div class="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-bold text-slate-900">
              Buat Kelompok Baru
            </h3>
            <p class="mt-1 text-sm text-slate-500">
              Isi informasi kelompok proyekmu.
            </p>
          </div>

          <button
            @click="closeCreateForm"
            class="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <form @submit.prevent="submitCreateGroup" class="mt-6 space-y-4">

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Nama Pembuat Kelompok
            </label>

            <input
              v-model="newGroup.creatorName"
              required
              type="text"
              placeholder="Masukkan nama lengkap"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Gmail Pembuat Kelompok
            </label>

            <input
              v-model="newGroup.creatorEmail"
              required
              type="email"
              placeholder="nama@gmail.com"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <p class="mt-1 text-xs text-slate-400">
              Gunakan alamat Gmail aktif.
            </p>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Nama Kelompok
            </label>

            <input
              v-model="newGroup.title"
              required
              maxlength="60"
              type="text"
              placeholder="Contoh: Smart Campus"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Kategori
            </label>

            <select
              v-model="newGroup.category"
              class="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option>Web Development</option>
              <option>Artificial Intelligence</option>
              <option>UI/UX Design</option>
              <option>Data Science</option>
            </select>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Deskripsi Kelompok
            </label>

            <textarea
              v-model="newGroup.description"
              required
              maxlength="500"
              rows="3"
              placeholder="Jelaskan tujuan dan proyek kelompok..."
              class="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Keahlian yang Dibutuhkan
            </label>

            <input
              v-model="newGroup.skills"
              required
              type="text"
              placeholder="Contoh: Vue.js, Python, Figma"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <p class="mt-1 text-xs text-slate-400">
              Pisahkan setiap keahlian menggunakan koma.
            </p>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Kapasitas Maksimal Anggota
            </label>

            <input
              v-model.number="newGroup.capacity"
              required
              type="number"
              min="2"
              max="20"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div class="flex gap-3 pt-2">
            <button
              type="button"
              @click="closeCreateForm"
              class="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>

            <button
              type="submit"
              class="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Buat Kelompok
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- GROUP DETAIL MODAL -->
    <div
      v-if="selectedGroup && !showJoinForm"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      @click.self="closeGroupDetail"
    >
      <div class="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div class="flex items-start justify-between gap-4">
          <div>
            <span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {{ selectedGroup.category }}
            </span>

            <h3 class="mt-4 text-2xl font-bold text-slate-900">
              {{ selectedGroup.title }}
            </h3>
          </div>

          <button
            @click="closeGroupDetail"
            class="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <p class="mt-4 text-sm leading-relaxed text-slate-600">
          {{ selectedGroup.description }}
        </p>

        <div class="mt-6">
          <h4 class="text-sm font-bold text-slate-800">
            Keahlian yang Dibutuhkan
          </h4>

          <div class="mt-3 flex flex-wrap gap-2">
            <span
              v-for="skill in selectedGroup.skills"
              :key="skill"
              class="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600"
            >
              {{ skill }}
            </span>
          </div>
        </div>

        <div class="mt-6 rounded-xl bg-slate-50 p-4">
          <div class="flex justify-between text-sm">
            <span class="text-slate-500">
              Jumlah Anggota
            </span>

            <span class="font-bold text-slate-800">
              {{ getMemberCount(selectedGroup) }}/{{ selectedGroup.capacity }}
            </span>
          </div>

          <div class="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              class="h-full rounded-full bg-indigo-600"
              :style="{ width: `${Math.min((getMemberCount(selectedGroup) / selectedGroup.capacity) * 100, 100)}%` }"
            ></div>
          </div>

          <div
            v-if="selectedGroup.members.length"
            class="mt-4 border-t border-slate-200 pt-4"
          >
            <h4 class="text-sm font-bold text-slate-800">
              Anggota Kelompok
            </h4>

            <div class="mt-3 space-y-3">
              <div
                v-for="member in selectedGroup.members"
                :key="member.email"
                class="flex items-center justify-between gap-3"
              >
                <div>
                  <p class="text-sm font-semibold text-slate-800">
                    {{ member.name }}
                  </p>
                  <p class="text-xs text-slate-500">
                    {{ member.email }}
                  </p>
                </div>

                <span class="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                  {{ member.role === 'creator' ? 'Pembuat' : 'Anggota' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="applicationSubmitted"
          class="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4"
        >
          <p class="font-semibold text-emerald-800">
            Pengajuan berhasil dikirim!
          </p>

          <p class="mt-1 text-sm text-emerald-700">
            Pengajuanmu tersimpan dan menunggu persetujuan pembuat kelompok.
          </p>
        </div>

        <div class="mt-6 flex gap-3">
          <button
            @click="closeGroupDetail"
            class="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            Tutup
          </button>

          <button
            v-if="!applicationSubmitted"
            @click="openJoinForm"
            :disabled="getMemberCount(selectedGroup) >= selectedGroup.capacity"
            class="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {{ getMemberCount(selectedGroup) >= selectedGroup.capacity ? 'Kelompok Penuh' : 'Ajukan Bergabung' }}
          </button>
        </div>
      </div>
    </div>

    <!-- JOIN APPLICATION MODAL -->
    <div
      v-if="selectedGroup && showJoinForm"
      class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      @click.self="showJoinForm = false"
    >
      <div class="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-xl font-bold text-slate-900">
              Ajukan Bergabung
            </h3>

            <p class="mt-1 text-sm text-slate-500">
              {{ selectedGroup.title }}
            </p>
          </div>

          <button
            @click="showJoinForm = false"
            class="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
          >
            ×
          </button>
        </div>

        <form @submit.prevent="submitApplication" class="mt-6 space-y-4">
          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Nama Lengkap
            </label>

            <input
              v-model="application.name"
              required
              type="text"
              placeholder="Masukkan nama lengkap"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Gmail
            </label>

            <input
              v-model="application.email"
              required
              type="email"
              placeholder="nama@gmail.com"
              class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <p class="mt-1 text-xs text-slate-400">
              Gunakan alamat Gmail yang valid.
            </p>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Keahlian
            </label>

            <textarea
              v-model="application.skills"
              required
              rows="2"
              placeholder="Jelaskan keahlian yang kamu miliki..."
              class="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div>
            <label class="mb-1.5 block text-sm font-semibold text-slate-700">
              Alasan Bergabung
            </label>

            <textarea
              v-model="application.motivation"
              required
              rows="3"
              placeholder="Mengapa kamu ingin bergabung dengan kelompok ini?"
              class="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            ></textarea>
          </div>

          <div class="flex gap-3 pt-2">
            <button
              type="button"
              @click="showJoinForm = false"
              class="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Kembali
            </button>

            <button
              type="submit"
              class="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Kirim Pengajuan
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>
