
<script setup>
import { computed, ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import {
  getGroups,
  getApplications,
  updateApplication as updateApplicationStorage,
} from '../utils/rencangStorage'

const groups = ref([])
const applications = ref([])
const activeFilter = ref('pending')
const message = ref('')

function loadData() {
  try {
    // Ambil kelompok yang dibuat pada perangkat ini
    groups.value = getGroups().filter(group => group.createdByMe === true)

    // Ambil seluruh pengajuan
    applications.value = getApplications()
  } catch (error) {
    console.error('Gagal memuat data:', error)
    message.value = 'Gagal memuat data pengajuan.'
  }
}

const ownedApplications = computed(() => {
  return applications.value.filter(application =>
    groups.value.some(
      group => String(group.id) === String(application.groupId),
    ),
  )
})

const filteredApplications = computed(() => {
  return ownedApplications.value
    .filter(application => application.status === activeFilter.value)
    .sort((a, b) => {
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    })
})

const pendingCount = computed(() =>
  ownedApplications.value.filter(
    application => application.status === 'pending',
  ).length,
)

const approvedCount = computed(() =>
  ownedApplications.value.filter(
    application => application.status === 'approved',
  ).length,
)

const rejectedCount = computed(() =>
  ownedApplications.value.filter(
    application => application.status === 'rejected',
  ).length,
)

function updateApplication(application, newStatus) {
  try {
    updateApplicationStorage(application, newStatus)

    loadData()

    message.value = newStatus === 'approved'
      ? 'Pengajuan berhasil diterima. Anggota telah ditambahkan ke kelompok.'
      : 'Pengajuan berhasil ditolak.'
  } catch (error) {
    console.error('Gagal memperbarui pengajuan:', error)
    message.value = error.message || 'Terjadi kesalahan saat memperbarui pengajuan.'
  }
}

function getGroupName(groupId) {
  const group = groups.value.find(
    item => String(item.id) === String(groupId),
  )

  return group?.title || 'Kelompok tidak ditemukan'
}

function formatDate(date) {
  if (!date) return '-'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '-'

  return parsedDate.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function refreshData() {
  loadData()
  message.value = ''
}

onMounted(loadData)
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="border-b border-slate-200 bg-white">
      <nav class="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <RouterLink to="/" class="text-2xl font-black text-blue-700">
          RENCANG.
        </RouterLink>

        <RouterLink
          to="/my-groups"
          class="text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          ← Kelompok Saya
        </RouterLink>
      </nav>
    </header>

    <main class="mx-auto max-w-6xl px-5 py-12">
      <div>
        <p class="text-sm font-bold uppercase tracking-widest text-blue-600">
          Pengelolaan Kelompok
        </p>

        <h1 class="mt-2 text-3xl font-black text-slate-900">
          Pengajuan Anggota
        </h1>

        <p class="mt-3 text-slate-500">
          Tinjau permintaan mahasiswa yang ingin bergabung dengan kelompokmu.
        </p>
      </div>

      <!-- Ringkasan pengajuan -->
      <div class="mt-8 grid gap-4 sm:grid-cols-3">
        <button
          class="rounded-2xl border p-5 text-left transition"
          :class="activeFilter === 'pending'
            ? 'border-amber-400 bg-amber-50'
            : 'border-slate-200 bg-white hover:border-amber-300'"
          @click="activeFilter = 'pending'; message = ''"
        >
          <p class="text-sm font-medium text-slate-500">Menunggu</p>
          <p class="mt-2 text-3xl font-black text-amber-600">
            {{ pendingCount }}
          </p>
        </button>

        <button
          class="rounded-2xl border p-5 text-left transition"
          :class="activeFilter === 'approved'
            ? 'border-emerald-400 bg-emerald-50'
            : 'border-slate-200 bg-white hover:border-emerald-300'"
          @click="activeFilter = 'approved'; message = ''"
        >
          <p class="text-sm font-medium text-slate-500">Diterima</p>
          <p class="mt-2 text-3xl font-black text-emerald-600">
            {{ approvedCount }}
          </p>
        </button>

        <button
          class="rounded-2xl border p-5 text-left transition"
          :class="activeFilter === 'rejected'
            ? 'border-rose-400 bg-rose-50'
            : 'border-slate-200 bg-white hover:border-rose-300'"
          @click="activeFilter = 'rejected'; message = ''"
        >
          <p class="text-sm font-medium text-slate-500">Ditolak</p>
          <p class="mt-2 text-3xl font-black text-rose-600">
            {{ rejectedCount }}
          </p>
        </button>
      </div>

      <!-- Notifikasi -->
      <div
        v-if="message"
        class="mt-6 rounded-xl bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700"
      >
        {{ message }}
      </div>

      <section class="mt-10">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-xl font-bold text-slate-900">
            {{
              activeFilter === 'pending'
                ? 'Pengajuan Menunggu'
                : activeFilter === 'approved'
                  ? 'Pengajuan Diterima'
                  : 'Pengajuan Ditolak'
            }}
          </h2>

          <button
            class="text-sm font-semibold text-blue-600 hover:text-blue-800"
            @click="refreshData"
          >
            ↻ Muat ulang
          </button>
        </div>

        <!-- Daftar pengajuan -->
        <div
          v-if="filteredApplications.length"
          class="mt-5 space-y-4"
        >
          <article
            v-for="(application, index) in filteredApplications"
            :key="application.groupId + '-' + application.email + '-' + (application.createdAt || index)"
            class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <span class="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  {{ getGroupName(application.groupId) }}
                </span>

                <h3 class="mt-4 text-xl font-bold text-slate-900">
                  {{ application.name }}
                </h3>

                <p class="mt-1 text-sm text-slate-500">
                  {{ application.email }}
                </p>
              </div>

              <span
                v-if="application.status === 'pending'"
                class="w-fit rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700"
              >
                Menunggu persetujuan
              </span>

              <span
                v-else-if="application.status === 'approved'"
                class="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
              >
                Diterima
              </span>

              <span
                v-else
                class="w-fit rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
              >
                Ditolak
              </span>
            </div>

            <div class="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Keahlian
                </p>
                <p class="mt-2 text-sm text-slate-700">
                  {{ application.skills || 'Belum diisi' }}
                </p>
              </div>

              <div>
                <p class="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Tanggal pengajuan
                </p>
                <p class="mt-2 text-sm text-slate-700">
                  {{ formatDate(application.createdAt) }}
                </p>
              </div>
            </div>

            <div class="mt-5">
              <p class="text-xs font-bold uppercase tracking-wide text-slate-400">
                Alasan ingin bergabung
              </p>

              <p class="mt-2 whitespace-pre-line text-sm leading-7 text-slate-600">
                {{ application.motivation || 'Tidak ada alasan yang dicantumkan.' }}
              </p>
            </div>

            <!-- Tombol tindakan -->
            <div
              v-if="application.status === 'pending'"
              class="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"
            >
              <button
                class="rounded-xl border border-rose-200 px-5 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                @click="updateApplication(application, 'rejected')"
              >
                Tolak Pengajuan
              </button>

              <button
                class="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                @click="updateApplication(application, 'approved')"
              >
                Terima Anggota
              </button>
            </div>
          </article>
        </div>

        <!-- Kondisi kosong -->
        <div
          v-else
          class="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"
        >
          <div class="text-4xl">
            {{
              activeFilter === 'pending'
                ? '📨'
                : activeFilter === 'approved'
                  ? '✓'
                  : '—'
            }}
          </div>

          <h3 class="mt-4 text-lg font-bold text-slate-900">
            {{
              activeFilter === 'pending'
                ? 'Belum ada pengajuan baru'
                : activeFilter === 'approved'
                  ? 'Belum ada anggota yang diterima'
                  : 'Belum ada pengajuan yang ditolak'
            }}
          </h3>

          <p class="mt-2 text-sm text-slate-500">
            Pengajuan untuk kelompok yang kamu buat akan muncul di sini.
          </p>
        </div>
      </section>
    </main>
  </div>
</template>
