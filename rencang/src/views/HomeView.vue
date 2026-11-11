<script setup>
import { computed, ref } from 'vue'

const searchQuery = ref('')
const activeCategory = ref('Semua')
const showCreateForm = ref(false)
const selectedGroup = ref(null)
const showJoinForm = ref(false)
const applicationSubmitted = ref(false)

const categories = [
  'Semua',
  'Web Development',
  'Artificial Intelligence',
  'UI/UX Design',
  'Data Science',
]

const groups = ref([
  {
    id: 1,
    title: 'Campus Connect',
    category: 'Web Development',
    description: 'Membangun platform untuk membantu mahasiswa menemukan teman belajar dan berkolaborasi dalam proyek kampus.',
    skills: ['Vue.js', 'Tailwind CSS', 'Node.js'],
    members: 3,
    capacity: 5,
  },
  {
    id: 2,
    title: 'AI Study Buddy',
    category: 'Artificial Intelligence',
    description: 'Mengembangkan asisten belajar berbasis AI yang membantu mahasiswa memahami materi kuliah dengan lebih mudah.',
    skills: ['Python', 'Machine Learning', 'API'],
    members: 2,
    capacity: 4,
  },
  {
    id: 3,
    title: 'DesignSpace',
    category: 'UI/UX Design',
    description: 'Merancang pengalaman pengguna aplikasi pendidikan yang intuitif dan nyaman digunakan.',
    skills: ['Figma', 'Prototyping', 'Research'],
    members: 4,
    capacity: 5,
  },
  {
    id: 4,
    title: 'DataInsight',
    category: 'Data Science',
    description: 'Menganalisis data pendidikan untuk menemukan pola belajar dan menghasilkan wawasan bermanfaat.',
    skills: ['Python', 'Pandas', 'Visualization'],
    members: 2,
    capacity: 5,
  },
  {
    id: 5,
    title: 'EcoTrack',
    category: 'Web Development',
    description: 'Membuat aplikasi web untuk membantu pengguna memantau kebiasaan ramah lingkungan.',
    skills: ['JavaScript', 'Vue.js', 'CSS'],
    members: 3,
    capacity: 6,
  },
  {
    id: 6,
    title: 'Smart Vision',
    category: 'Artificial Intelligence',
    description: 'Mengeksplorasi teknologi computer vision untuk membuat prototipe aplikasi pengenalan objek.',
    skills: ['Python', 'OpenCV', 'AI'],
    members: 4,
    capacity: 4,
  },
])

const newGroup = ref({
  title: '',
  category: 'Web Development',
  description: '',
  skills: '',
  capacity: 5,
})

const application = ref({
  name: '',
  email: '',
  skills: '',
  motivation: '',
})

const filteredGroups = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()

  return groups.value.filter((group) => {
    const matchesCategory =
      activeCategory.value === 'Semua' ||
      group.category === activeCategory.value

    const text = [
      group.title,
      group.category,
      group.description,
      ...group.skills,
    ].join(' ').toLowerCase()

    return matchesCategory && text.includes(query)
  })
})

function handleSearch() {
  document.getElementById('daftar-kelompok')?.scrollIntoView({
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
  }
}

function submitCreateGroup() {
  const title = newGroup.value.title.trim()
  const description = newGroup.value.description.trim()
  const skills = newGroup.value.skills
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean)

  if (!title || !description || skills.length === 0) {
    alert('Lengkapi semua informasi kelompok.')
    return
  }

  groups.value.unshift({
    id: Date.now(),
    title,
    category: newGroup.value.category,
    description,
    skills,
    members: 1,
    capacity: Number(newGroup.value.capacity),
  })

  activeCategory.value = 'Semua'
  searchQuery.value = ''
  closeCreateForm()

  document.getElementById('daftar-kelompok')?.scrollIntoView({
    behavior: 'smooth',
  })
}

function handleGroupAction(group) {
  selectedGroup.value = group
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

function submitApplication() {
  if (!selectedGroup.value) return

  applicationSubmitted.value = true

  console.log('Contoh pengajuan bergabung:', {
    groupId: selectedGroup.value.id,
    groupName: selectedGroup.value.title,
    ...application.value,
  })
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <nav class="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <a href="#" class="text-2xl font-black tracking-tight text-blue-700">
          RENCANG<span class="text-slate-900">.</span>
        </a>

        <div class="hidden items-center gap-8 md:flex">
          <a href="#beranda" class="text-sm font-medium text-slate-600 hover:text-blue-700">Beranda</a>
          <a href="#daftar-kelompok" class="text-sm font-medium text-slate-600 hover:text-blue-700">Cari Kelompok</a>
          <a href="#tentang" class="text-sm font-medium text-slate-600 hover:text-blue-700">Tentang</a>
        </div>

        <button
          class="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          @click="handleCreateGroup"
        >
          + Buat Kelompok
        </button>
      </nav>
    </header>

    <main>
      <section id="beranda" class="relative overflow-hidden bg-white">
        <div class="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28 lg:px-8">
          <div>
            <span class="inline-flex rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
              ✦ Kolaborasi Mahasiswa
            </span>

            <h1 class="mt-6 text-4xl font-black leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Temukan Teman,<br />
              <span class="text-blue-600">Wujudkan Karya.</span>
            </h1>

            <p class="mt-6 max-w-lg text-base leading-8 text-slate-600">
              Temukan kelompok yang sesuai dengan minatmu, bertemu teman baru,
              dan bangun proyek bersama mahasiswa yang memiliki visi serupa.
            </p>

            <div class="mt-8 flex flex-wrap gap-3">
              <a href="#daftar-kelompok" class="rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700">
                Temukan Kelompok →
              </a>

              <button class="rounded-xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50" @click="handleCreateGroup">
                Mulai Kelompok
              </button>
            </div>

            <div class="mt-10 flex flex-wrap gap-8 text-sm text-slate-500">
              <div><strong class="block text-2xl font-bold text-slate-900">{{ groups.length }}+</strong>Contoh kelompok</div>
              <div><strong class="block text-2xl font-bold text-slate-900">4</strong>Kategori proyek</div>
              <div><strong class="block text-2xl font-bold text-slate-900">100%</strong>Semangat kolaborasi</div>
            </div>
          </div>

          <div class="rounded-3xl border border-slate-200 bg-slate-50 p-6 shadow-xl shadow-slate-200/50 sm:p-8">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium text-slate-500">Eksplorasi komunitas</p>
                <h2 class="mt-1 text-xl font-bold text-slate-900">Kolaborasi dimulai di sini</h2>
              </div>
              <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl">✦</div>
            </div>

            <div class="mt-6 space-y-4">
              <div v-for="(item, index) in groups.slice(0, 3)" :key="item.id" class="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4">
                <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                  {{ ['01', '02', '03'][index] }}
                </div>
                <div class="min-w-0 flex-1">
                  <h3 class="truncate font-bold text-slate-900">{{ item.title }}</h3>
                  <p class="mt-1 truncate text-sm text-slate-500">{{ item.category }}</p>
                </div>
                <span class="text-blue-600">↗</span>
              </div>
            </div>

            <div class="mt-5 rounded-2xl bg-blue-600 p-5 text-white">
              <p class="text-sm text-blue-100">Punya ide menarik?</p>
              <p class="mt-1 text-lg font-bold">Ajak orang lain mewujudkannya.</p>
              <button class="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50" @click="handleCreateGroup">
                Buat kelompok sekarang
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="daftar-kelompok" class="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div class="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <span class="text-sm font-bold uppercase tracking-widest text-blue-600">Jelajahi peluang</span>
            <h2 class="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Temukan kelompokmu</h2>
            <p class="mt-3 max-w-xl leading-7 text-slate-500">Cari proyek menarik, pelajari kebutuhan tim, dan temukan tempat untuk mengembangkan kemampuanmu.</p>
          </div>

          <p class="text-sm text-slate-500">
            Menampilkan <strong class="text-slate-900">{{ filteredGroups.length }}</strong> kelompok
          </p>
        </div>

        <div class="mt-8 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex sm:gap-3">
          <div class="flex flex-1 items-center gap-3 px-3">
            <span class="text-xl text-slate-400">⌕</span>
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Cari nama kelompok, kategori, atau keahlian..."
              class="w-full bg-transparent py-3 text-sm outline-none placeholder:text-slate-400"
              @keyup.enter="handleSearch"
            />
          </div>

          <button class="mt-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 sm:mt-0" @click="handleSearch">
            Cari Kelompok
          </button>
        </div>

        <div class="mt-6 flex gap-2 overflow-x-auto pb-2">
          <button
            v-for="category in categories"
            :key="category"
            class="shrink-0 rounded-full border px-4 py-2.5 text-sm font-semibold transition"
            :class="activeCategory === category ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'"
            @click="activeCategory = category"
          >
            {{ category }}
          </button>
        </div>

        <div v-if="filteredGroups.length" class="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <article v-for="group in filteredGroups" :key="group.id" class="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50">
            <div class="flex items-start justify-between gap-3">
              <span class="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">{{ group.category }}</span>
              <span v-if="group.members >= group.capacity" class="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600">Penuh</span>
              <span v-else class="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Mencari anggota</span>
            </div>

            <h3 class="mt-5 text-xl font-bold text-slate-900">{{ group.title }}</h3>
            <p class="mt-3 flex-1 text-sm leading-7 text-slate-500">{{ group.description }}</p>

            <div class="mt-5 flex flex-wrap gap-2">
              <span v-for="skill in group.skills" :key="skill" class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">{{ skill }}</span>
            </div>

            <div class="mt-6 border-t border-slate-100 pt-5">
              <div class="mb-4 flex items-center justify-between text-sm">
                <span class="text-slate-500">Anggota kelompok</span>
                <strong class="text-slate-800">{{ group.members }} / {{ group.capacity }}</strong>
              </div>

              <div class="h-2 overflow-hidden rounded-full bg-slate-100">
                <div class="h-full rounded-full bg-blue-600" :style="{ width: Math.min((group.members / group.capacity) * 100, 100) + '%' }"></div>
              </div>

              <button
                class="mt-5 w-full rounded-xl px-4 py-3 text-sm font-semibold transition"
                :class="group.members >= group.capacity ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-blue-600 text-white hover:bg-blue-700'"
                :disabled="group.members >= group.capacity"
                @click="handleGroupAction(group)"
              >
                {{ group.members >= group.capacity ? 'Kelompok Penuh' : 'Lihat Kelompok →' }}
              </button>
            </div>
          </article>
        </div>

        <div v-else class="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div class="text-4xl">⌕</div>
          <h3 class="mt-4 text-xl font-bold text-slate-900">Kelompok tidak ditemukan</h3>
          <p class="mt-2 text-sm text-slate-500">Coba kata kunci atau kategori lainnya.</p>
          <button class="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700" @click="searchQuery = ''; activeCategory = 'Semua'">
            Reset pencarian
          </button>
        </div>
      </section>

      <section id="tentang" class="bg-slate-900 px-5 py-16 text-white">
        <div class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <span class="text-sm font-semibold uppercase tracking-widest text-blue-300">Saatnya berkolaborasi</span>
            <h2 class="mt-3 text-3xl font-black sm:text-4xl">Ide hebat dimulai bersama.</h2>
            <p class="mt-3 max-w-xl leading-7 text-slate-300">Buat kelompokmu sendiri dan temukan mahasiswa yang siap tumbuh serta berkarya bersama.</p>
          </div>

          <button class="shrink-0 rounded-xl bg-blue-500 px-6 py-4 font-semibold text-white transition hover:bg-blue-400" @click="handleCreateGroup">
            + Buat Kelompok
          </button>
        </div>
      </section>
    </main>

    <footer class="border-t border-slate-200 bg-white px-5 py-8">
      <div class="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-sm text-slate-500 sm:flex-row">
        <p class="font-bold tracking-wide text-blue-700">RENCANG.</p>
        <p>Temukan Teman, Wujudkan Karya.</p>
        <p>© 2026 RENCANG. Prototipe aplikasi mahasiswa.</p>
      </div>
    </footer>

    <!-- CREATE GROUP MODAL -->
    <div v-if="showCreateForm" class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm" @click.self="closeCreateForm">
      <div class="my-auto w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div class="mb-6 flex items-start justify-between gap-4">
          <div>
            <span class="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">RENCANG COMMUNITY</span>
            <h2 class="mt-3 text-2xl font-bold text-slate-900">Buat Kelompok Baru</h2>
            <p class="mt-2 text-sm leading-6 text-slate-500">Ceritakan ide proyekmu dan temukan rekan kolaborasi.</p>
          </div>
          <button type="button" aria-label="Tutup formulir" class="h-10 w-10 shrink-0 rounded-xl text-xl text-slate-500 hover:bg-slate-100" @click="closeCreateForm">&times;</button>
        </div>

        <form class="space-y-5" @submit.prevent="submitCreateGroup">
          <div>
            <label for="group-title" class="mb-2 block text-sm font-semibold text-slate-700">Nama kelompok</label>
            <input id="group-title" v-model="newGroup.title" required maxlength="60" placeholder="Contoh: AI Study Buddy" class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
          </div>

          <div>
            <label for="group-category" class="mb-2 block text-sm font-semibold text-slate-700">Kategori proyek</label>
            <select id="group-category" v-model="newGroup.category" required class="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500">
              <option>Web Development</option>
              <option>Artificial Intelligence</option>
              <option>UI/UX Design</option>
              <option>Data Science</option>
            </select>
          </div>

          <div>
            <label for="group-description" class="mb-2 block text-sm font-semibold text-slate-700">Deskripsi kelompok</label>
            <textarea id="group-description" v-model="newGroup.description" required minlength="10" maxlength="500" rows="4" placeholder="Jelaskan ide proyek, tujuan, dan kegiatan kelompok..." class="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"></textarea>
          </div>

          <div>
            <label for="group-skills" class="mb-2 block text-sm font-semibold text-slate-700">Keahlian yang dibutuhkan</label>
            <input id="group-skills" v-model="newGroup.skills" required placeholder="Contoh: Vue.js, Python, Figma" class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
            <p class="mt-2 text-xs text-slate-500">Pisahkan setiap keahlian dengan tanda koma.</p>
          </div>

          <div>
            <label for="group-capacity" class="mb-2 block text-sm font-semibold text-slate-700">Kapasitas anggota termasuk dirimu</label>
            <select id="group-capacity" v-model.number="newGroup.capacity" required class="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500">
              <option :value="2">2 orang</option>
              <option :value="3">3 orang</option>
              <option :value="4">4 orang</option>
              <option :value="5">5 orang</option>
              <option :value="6">6 orang</option>
              <option :value="8">8 orang</option>
              <option :value="10">10 orang</option>
            </select>
          </div>

          <div class="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
            <button type="button" class="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:flex-1" @click="closeCreateForm">Batal</button>
            <button type="submit" class="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 sm:flex-1">+ Buat Kelompok</button>
          </div>
        </form>
      </div>
    </div>

    <!-- GROUP DETAIL AND JOIN MODAL -->
    <div v-if="selectedGroup" class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm" @click.self="closeGroupDetail">
      <div class="my-auto w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div class="flex items-start justify-between gap-4">
          <div>
            <span class="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">{{ selectedGroup.category }}</span>
            <h2 class="mt-4 text-2xl font-bold text-slate-900">{{ selectedGroup.title }}</h2>
          </div>
          <button type="button" aria-label="Tutup detail" class="h-10 w-10 rounded-xl text-xl text-slate-500 hover:bg-slate-100" @click="closeGroupDetail">&times;</button>
        </div>

        <template v-if="!showJoinForm">
          <p class="mt-4 text-sm leading-7 text-slate-600">{{ selectedGroup.description }}</p>

          <h3 class="mt-6 text-sm font-bold text-slate-800">Keahlian yang dibutuhkan</h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <span v-for="skill in selectedGroup.skills" :key="skill" class="rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">{{ skill }}</span>
          </div>

          <div class="mt-6 rounded-2xl bg-slate-50 p-4">
            <div class="flex justify-between text-sm">
              <span class="text-slate-500">Kapasitas anggota</span>
              <strong>{{ selectedGroup.members }} / {{ selectedGroup.capacity }}</strong>
            </div>
            <div class="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
              <div class="h-full rounded-full bg-blue-600" :style="{ width: Math.min((selectedGroup.members / selectedGroup.capacity) * 100, 100) + '%' }"></div>
            </div>
          </div>

          <button class="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white hover:bg-blue-700" @click="showJoinForm = true">Ajukan Bergabung →</button>
        </template>

        <template v-else-if="!applicationSubmitted">
          <p class="mt-3 text-sm leading-6 text-slate-500">Isi informasi berikut untuk mengajukan permintaan bergabung.</p>

          <form class="mt-5 space-y-4" @submit.prevent="submitApplication">
            <div>
              <label for="app-name" class="mb-2 block text-sm font-semibold text-slate-700">Nama lengkap</label>
              <input id="app-name" v-model="application.name" required class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" placeholder="Nama kamu" />
            </div>

            <div>
              <label for="app-email" class="mb-2 block text-sm font-semibold text-slate-700">Email</label>
              <input id="app-email" v-model="application.email" type="email" required class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" placeholder="nama@email.com" />
            </div>

            <div>
              <label for="app-skills" class="mb-2 block text-sm font-semibold text-slate-700">Keahlianmu</label>
              <input id="app-skills" v-model="application.skills" required class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" placeholder="Contoh: HTML, Python" />
            </div>

            <div>
              <label for="app-motivation" class="mb-2 block text-sm font-semibold text-slate-700">Alasan ingin bergabung</label>
              <textarea id="app-motivation" v-model="application.motivation" required minlength="10" rows="3" class="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" placeholder="Ceritakan motivasimu..."></textarea>
            </div>

            <button type="submit" class="w-full rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white hover:bg-blue-700">Kirim Pengajuan</button>
          </form>
        </template>

        <div v-else class="py-8 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">✓</div>
          <h3 class="mt-5 text-xl font-bold text-slate-900">Pengajuan berhasil disimulasikan!</h3>
          <p class="mt-3 text-sm leading-7 text-slate-500">Ini masih prototipe. Pengajuan belum tersimpan ke database dan belum dikirim ke pembuat kelompok.</p>
          <button class="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700" @click="closeGroupDetail">Selesai</button>
        </div>
      </div>
    </div>
  </div>
</template>
