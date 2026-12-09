
<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import {
  getGroups,
  getApplications,
} from '../utils/rencangStorage'

const myGroups = ref([])
const myApplications = ref([])
const loading = ref(false)
const errorMessage = ref('')

function loadData() {
  loading.value = true
  errorMessage.value = ''

  try {
    const allGroups = getGroups()
    const allApplications = getApplications()

    // Kelompok yang dibuat oleh pengguna.
    const createdGroups = allGroups.filter(
      group => group.createdByMe === true
    )

    // Kelompok dengan pengajuan yang sudah diterima.
    const approvedGroupIds = new Set(
      allApplications
        .filter(application => application.status === 'approved')
        .map(application => String(application.groupId))
    )

    // Gabungkan kelompok buatan sendiri dan kelompok yang diikuti.
    const combinedGroups = new Map()

    createdGroups.forEach(group => {
      combinedGroups.set(String(group.id), {
        ...group,
        role: 'creator',
      })
    })

    allGroups.forEach(group => {
      if (approvedGroupIds.has(String(group.id))) {
        if (!combinedGroups.has(String(group.id))) {
          combinedGroups.set(String(group.id), {
            ...group,
            role: 'member',
          })
        }
      }
    })

    myGroups.value = Array.from(combinedGroups.values())

    // Riwayat pengajuan pada perangkat ini.
    myApplications.value = allApplications

  } catch (error) {
    console.error('Gagal memuat data RENCANG:', error)
    errorMessage.value = 'Gagal memuat data. Silakan coba lagi.'
  } finally {
    loading.value = false
  }
}

function refreshData() {
  loadData()
}

// Mengambil anggota yang sudah disetujui dan mengurutkannya.
function getOrderedMembers(group) {
  if (!Array.isArray(group.members)) {
    return []
  }

  return group.members
    .filter(member => member.status === 'approved')
    .sort((a, b) => {
      return Number(a.memberNumber || 0) -
        Number(b.memberNumber || 0)
    })
}

// Menghitung jumlah anggota yang sudah disetujui.
function getMemberCount(group) {
  return getOrderedMembers(group).length
}

// Menampilkan nomor anggota.
function getMemberNumber(member, index) {
  return Number(member.memberNumber) || index + 1
}

// Menampilkan nama kelompok berdasarkan ID.
function getGroupName(groupId) {
  const group = myGroups.value.find(
    item => String(item.id) === String(groupId)
  )

  if (group) return group.title

  const allGroups = getGroups()

  const found = allGroups.find(
    item => String(item.id) === String(groupId)
  )

  return found?.title || 'Kelompok tidak ditemukan'
}

function getStatusLabel(status) {
  const labels = {
    pending: 'Menunggu Persetujuan',
    approved: 'Diterima',
    rejected: 'Ditolak',
  }

  return labels[status] || 'Tidak diketahui'
}

function getStatusClass(status) {
  const classes = {
    pending: 'bg-amber-50 text-amber-700',
    approved: 'bg-emerald-50 text-emerald-700',
    rejected: 'bg-red-50 text-red-700',
  }

  return classes[status] || 'bg-slate-100 text-slate-600'
}

function formatDate(date) {
  if (!date) return '-'

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return '-'

  return parsedDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const pendingCount = computed(() =>
  myApplications.value.filter(
    item => item.status === 'pending'
  ).length
)

const approvedCount = computed(() =>
  myApplications.value.filter(
    item => item.status === 'approved'
  ).length
)

onMounted(loadData)
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">

    <!-- NAVBAR -->
    <header class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

        <RouterLink to="/" class="flex items-center gap-3">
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

        <RouterLink
          to="/"
          class="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          ← Beranda
        </RouterLink>

      </div>
    </header>

    <main class="mx-auto max-w-7xl px-5 py-10">

      <!-- HEADER HALAMAN -->
      <section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <h2 class="text-2xl font-bold text-slate-900 sm:text-3xl">
            Kelompok Saya
          </h2>

          <p class="mt-2 text-sm text-slate-500">
            Kelola kelompok yang kamu buat atau ikuti.
          </p>
        </div>

        <div class="flex gap-2">

          <button
            @click="refreshData"
            class="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
          >
            ↻ Perbarui
          </button>

          <RouterLink
            to="/"
            class="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Cari Kelompok
          </RouterLink>

        </div>
      </section>

      <!-- PESAN ERROR -->
      <div
        v-if="errorMessage"
        class="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {{ errorMessage }}
      </div>

      <!-- RINGKASAN -->
      <section class="mt-8 grid gap-4 sm:grid-cols-3">

        <div class="rounded-2xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">
            Kelompok Saya
          </p>

          <p class="mt-2 text-3xl font-bold text-slate-900">
            {{ myGroups.length }}
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">
            Pengajuan Menunggu
          </p>

          <p class="mt-2 text-3xl font-bold text-amber-600">
            {{ pendingCount }}
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-5">
          <p class="text-sm text-slate-500">
            Pengajuan Diterima
          </p>

          <p class="mt-2 text-3xl font-bold text-emerald-600">
            {{ approvedCount }}
          </p>
        </div>

      </section>

      <!-- DAFTAR KELOMPOK -->
      <section class="mt-12">

        <div class="mb-6">
          <h3 class="text-xl font-bold text-slate-900">
            Kelompok yang Saya Ikuti
          </h3>

          <p class="mt-1 text-sm text-slate-500">
            Daftar kelompok yang kamu buat atau ikuti.
          </p>
        </div>

        <div
          v-if="loading"
          class="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"
        >
          Memuat data kelompok...
        </div>

        <div
          v-else-if="myGroups.length"
          class="grid gap-5 md:grid-cols-2"
        >

          <article
            v-for="group in myGroups"
            :key="group.id"
            class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
          >

            <!-- KATEGORI DAN STATUS -->
            <div class="flex items-start justify-between gap-3">

              <span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {{ group.category }}
              </span>

              <span
                v-if="group.role === 'creator'"
                class="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700"
              >
                Ketua Kelompok
              </span>

              <span
                v-else
                class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
              >
                Anggota
              </span>

            </div>

            <!-- INFORMASI KELOMPOK -->
            <h4 class="mt-4 text-lg font-bold text-slate-900">
              {{ group.title }}
            </h4>

            <p class="mt-2 text-sm leading-relaxed text-slate-500">
              {{ group.description }}
            </p>

            <!-- KEAHLIAN -->
            <div class="mt-4 flex flex-wrap gap-2">

              <span
                v-for="skill in group.skills || []"
                :key="skill"
                class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                {{ skill }}
              </span>

            </div>

            <!-- DAFTAR ANGGOTA -->
            <div class="mt-5 border-t border-slate-100 pt-4">

              <div class="flex items-center justify-between text-sm">
                <span class="font-semibold text-slate-800">
                  Anggota Kelompok
                </span>

                <span class="font-semibold text-indigo-600">
                  {{ getMemberCount(group) }}/{{ group.capacity }}
                </span>
              </div>

              <div
                v-if="getOrderedMembers(group).length"
                class="mt-4 space-y-3"
              >

                <div
                  v-for="(member, index) in getOrderedMembers(group)"
                  :key="member.email || index"
                  class="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                >

                  <!-- NOMOR ANGGOTA -->
                  <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                    {{ getMemberNumber(member, index) }}
                  </div>

                  <!-- FOTO INISIAL -->
                  <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">
                    {{ (member.name || '?').charAt(0).toUpperCase() }}
                  </div>

                  <!-- IDENTITAS ANGGOTA -->
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-semibold text-slate-800">
                      {{ member.name }}
                    </p>

                    <p class="truncate text-xs text-slate-500">
                      {{ member.email }}
                    </p>
                  </div>

                  <!-- JABATAN -->
                  <span
                    v-if="member.role === 'creator'"
                    class="rounded-full bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-700"
                  >
                    Ketua
                  </span>

                  <span
                    v-else
                    class="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700"
                  >
                    Anggota
                  </span>

                </div>

              </div>

              <p
                v-else
                class="mt-3 text-xs text-slate-400"
              >
                Belum ada data nama anggota.
              </p>

              <!-- PROGRESS ANGGOTA -->
              <div class="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full rounded-full bg-indigo-600 transition-all"
                  :style="{
                    width: `${Math.min(
                      group.capacity > 0
                        ? (getMemberCount(group) / group.capacity) * 100
                        : 0,
                      100
                    )}%`,
                  }"
                ></div>
              </div>

              <p class="mt-2 text-right text-xs text-slate-400">
                {{ getMemberCount(group) }} dari {{ group.capacity }} anggota
              </p>

            </div>

            <!-- TOMBOL AKSI -->
            <div class="mt-5 grid gap-2">

              <RouterLink
                :to="`/groups/${group.id}/chat`"
                class="block rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Masuk Grup Chat →
              </RouterLink>

              <RouterLink
                v-if="group.role === 'creator'"
                to="/manage-applications"
                class="block rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-center text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                Kelola Pengajuan Anggota
              </RouterLink>

            </div>

          </article>

        </div>

        <!-- KOSONG -->
        <div
          v-else-if="!loading"
          class="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"
        >

          <div class="text-4xl">
            👥
          </div>

          <h4 class="mt-4 font-bold text-slate-800">
            Belum Ada Kelompok
          </h4>

          <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Kamu belum membuat atau mengikuti kelompok proyek.
            Temukan kelompok yang sesuai dengan minatmu.
          </p>

          <RouterLink
            to="/"
            class="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Jelajahi Kelompok
          </RouterLink>

        </div>

      </section>

      <!-- RIWAYAT PENGAJUAN -->
      <section class="mt-14">

        <div class="mb-6">
          <h3 class="text-xl font-bold text-slate-900">
            Pengajuan Bergabung
          </h3>

          <p class="mt-1 text-sm text-slate-500">
            Pantau status pengajuanmu ke kelompok lain.
          </p>
        </div>

        <div
          v-if="myApplications.length"
          class="space-y-4"
        >

          <article
            v-for="(item, index) in myApplications"
            :key="`${item.groupId}-${item.email}-${item.createdAt || index}`"
            class="rounded-2xl border border-slate-200 bg-white p-5"
          >

            <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

              <div>

                <p class="text-xs font-medium text-slate-400">
                  Nama Kelompok
                </p>

                <h4 class="mt-1 font-bold text-slate-900">
                  {{ getGroupName(item.groupId) }}
                </h4>

                <p class="mt-2 text-sm text-slate-500">
                  Diajukan oleh {{ item.name }}
                </p>

                <p class="mt-1 text-xs text-slate-400">
                  {{ formatDate(item.createdAt) }}
                </p>

              </div>

              <span
                class="w-fit rounded-full px-4 py-2 text-xs font-semibold"
                :class="getStatusClass(item.status)"
              >
                {{ getStatusLabel(item.status) }}
              </span>

            </div>

            <div class="mt-4 border-t border-slate-100 pt-4">

              <p class="text-xs font-semibold text-slate-500">
                Keahlian
              </p>

              <p class="mt-1 text-sm text-slate-700">
                {{ item.skills || 'Belum diisi' }}
              </p>

              <p class="mt-3 text-xs font-semibold text-slate-500">
                Alasan Bergabung
              </p>

              <p class="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {{ item.motivation || 'Tidak ada alasan yang dicantumkan.' }}
              </p>

            </div>

          </article>

        </div>

        <!-- BELUM ADA PENGAJUAN -->
        <div
          v-else
          class="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center"
        >

          <div class="text-4xl">
            📋
          </div>

          <h4 class="mt-4 font-bold text-slate-800">
            Belum Ada Pengajuan
          </h4>

          <p class="mt-2 text-sm text-slate-500">
            Pengajuan bergabung ke kelompok lain akan muncul di sini.
          </p>

        </div>

      </section>

    </main>

    <!-- FOOTER -->
    <footer class="mt-16 border-t border-slate-200 bg-white">
      <div class="mx-auto max-w-7xl px-5 py-7 text-center">

        <p class="font-bold text-slate-900">
          RENCANG
        </p>

        <p class="mt-1 text-xs text-slate-400">
          © 2026 RENCANG. Platform Kolaborasi Mahasiswa.
        </p>

      </div>
    </footer>

  </div>
</template>
