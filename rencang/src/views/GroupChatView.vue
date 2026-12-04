
<script setup>
import { computed, ref, nextTick, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import {
  getGroupById,
  getGroupMessages,
  sendGroupMessage,
  isValidGmail,
} from '../utils/rencangStorage'

const route = useRoute()

const messageInput = ref('')
const messageContainer = ref(null)

const group = ref(null)
const messages = ref([])

const senderName = ref('')
const senderEmail = ref('')

const loading = ref(true)
const errorMessage = ref('')
const successMessage = ref('')

const currentMember = computed(() => {
  if (!group.value || !Array.isArray(group.value.members)) {
    return null
  }

  const email = senderEmail.value.trim().toLowerCase()

  if (!email) return null

  return group.value.members.find(
    member => String(member.email || '').trim().toLowerCase() === email,
  ) || null
})

const isMember = computed(() => Boolean(currentMember.value))

const memberCount = computed(() => {
  return Array.isArray(group.value?.members)
    ? group.value.members.length
    : 0
})

const messagesWithMine = computed(() => {
  const currentEmail = senderEmail.value.trim().toLowerCase()

  return messages.value.map(message => ({
    ...message,
    mine: Boolean(
      currentEmail &&
      String(message.senderEmail || '').trim().toLowerCase() === currentEmail
    ),
    sender: message.senderName || 'Anggota',
    text: message.content || '',
    time: formatTime(message.createdAt),
  }))
})

function formatTime(date) {
  if (!date) return ''

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return ''

  return parsedDate.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(date) {
  if (!date) return ''

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return ''

  return parsedDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function loadGroupData() {
  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const groupId = route.params.id

    group.value = getGroupById(groupId)

    if (!group.value) {
      messages.value = []
      errorMessage.value = 'Kelompok tidak ditemukan.'
      return
    }

    messages.value = getGroupMessages(groupId)

    // Urutkan pesan dari yang paling lama ke terbaru
    messages.value.sort((a, b) => {
      return new Date(a.createdAt) - new Date(b.createdAt)
    })
  } catch (error) {
    console.error('Gagal memuat grup chat:', error)
    errorMessage.value = 'Gagal memuat data grup chat.'
  } finally {
    loading.value = false
  }
}

function identifyMember() {
  senderName.value = senderName.value.trim()
  senderEmail.value = senderEmail.value.trim().toLowerCase()

  if (!senderName.value) {
    errorMessage.value = 'Masukkan nama terlebih dahulu.'
    return
  }

  if (!isValidGmail(senderEmail.value)) {
    errorMessage.value = 'Masukkan alamat Gmail yang valid.'
    return
  }

  if (!currentMember.value) {
    errorMessage.value = 'Gmail ini belum terdaftar sebagai anggota kelompok yang diterima.'
    return
  }

  // Gunakan nama resmi dari data keanggotaan
  senderName.value = currentMember.value.name

  errorMessage.value = ''
  successMessage.value = 'Identitas anggota berhasil dikenali.'
}

async function sendMessage() {
  const text = messageInput.value.trim()

  if (!text) return

  if (!group.value) {
    errorMessage.value = 'Kelompok tidak ditemukan.'
    return
  }

  if (!isMember.value) {
    errorMessage.value = 'Kamu harus menjadi anggota yang diterima untuk mengirim pesan.'
    return
  }

  try {
    const newMessage = sendGroupMessage(
      group.value.id,
      {
        name: currentMember.value.name,
        email: currentMember.value.email,
      },
      text,
    )

    messages.value.push(newMessage)
    messageInput.value = ''

    errorMessage.value = ''

    await scrollToBottom()
  } catch (error) {
    console.error('Gagal mengirim pesan:', error)
    errorMessage.value = error.message || 'Pesan gagal dikirim.'
  }
}

async function scrollToBottom() {
  await nextTick()

  if (messageContainer.value) {
    messageContainer.value.scrollTop =
      messageContainer.value.scrollHeight
  }
}

function refreshMessages() {
  if (!group.value) return

  messages.value = getGroupMessages(group.value.id)

  messages.value.sort((a, b) => {
    return new Date(a.createdAt) - new Date(b.createdAt)
  })

  scrollToBottom()
}

watch(
  () => route.params.id,
  () => {
    loadGroupData()
  },
)

onMounted(() => {
  loadGroupData()
})
</script>

<template>
  <div class="group-chat-page">

    <!-- NAVBAR -->
    <header class="chat-navbar">
      <RouterLink to="/" class="brand">
        <span class="brand-icon">R</span>

        <span>
          <strong>RENCANG</strong>
          <small>Temukan Teman, Wujudkan Karya</small>
        </span>
      </RouterLink>

      <RouterLink to="/" class="back-home">
        ← Beranda
      </RouterLink>
    </header>

    <!-- LOADING -->
    <main
      v-if="loading"
      class="loading-state"
    >
      Memuat data kelompok...
    </main>

    <!-- KELOMPOK TIDAK DITEMUKAN -->
    <main
      v-else-if="!group"
      class="empty-state"
    >
      <h2>Kelompok tidak ditemukan</h2>

      <p>
        Kelompok ini mungkin sudah tidak tersedia.
      </p>

      <RouterLink to="/">
        Kembali ke Beranda
      </RouterLink>
    </main>

    <!-- CHAT LAYOUT -->
    <main
      v-else
      class="chat-layout"
    >

      <!-- SIDEBAR -->
      <aside class="group-sidebar">

        <RouterLink
          to="/my-groups"
          class="back-group"
        >
          ← Kembali ke Kelompok Saya
        </RouterLink>

        <!-- PROFIL KELOMPOK -->
        <div class="group-profile">

          <div class="group-avatar">
            {{ (group.title || 'G').charAt(0).toUpperCase() }}
          </div>

          <h2>{{ group.title }}</h2>

          <p>{{ group.category }}</p>

          <div class="member-summary">
            <span>{{ memberCount }} anggota</span>
            <span class="online-text">
              ● Status online belum tersedia
            </span>
          </div>

        </div>

        <!-- DAFTAR ANGGOTA -->
        <div class="member-section">

          <h3>Anggota Kelompok ({{ memberCount }})</h3>

          <div
            v-if="group.members?.length"
          >

            <div
              v-for="(member, index) in group.members"
              :key="member.email || index"
              class="member-item"
            >

              <div class="member-avatar">
                {{ (member.name || '?').charAt(0).toUpperCase() }}
              </div>

              <div class="member-info">
                <strong>{{ member.name }}</strong>

                <small>
                  {{ member.role === 'creator' ? 'Pembuat Kelompok' : 'Anggota' }}
                </small>
              </div>

            </div>

          </div>

          <p
            v-else
            class="empty-members"
          >
            Belum ada anggota kelompok.
          </p>

        </div>

      </aside>

      <!-- AREA CHAT -->
      <section class="chat-main">

        <!-- HEADER CHAT -->
        <div class="chat-header">

          <div class="chat-title">
            <h2>{{ group.title }}</h2>

            <p>
              Ruang komunikasi anggota kelompok
            </p>
          </div>

          <span class="chat-member-count">
            {{ memberCount }} anggota
          </span>

        </div>

        <!-- IDENTITAS ANGGOTA -->
        <div
          v-if="!isMember"
          class="identity-panel"
        >

          <h3>Identifikasi Anggota</h3>

          <p>
            Masukkan nama dan Gmail yang digunakan saat membuat kelompok
            atau mengajukan keanggotaan.
          </p>

          <form
            class="identity-form"
            @submit.prevent="identifyMember"
          >

            <input
              v-model="senderName"
              type="text"
              placeholder="Nama kamu"
              autocomplete="name"
            />

            <input
              v-model="senderEmail"
              type="email"
              placeholder="nama@gmail.com"
              autocomplete="email"
            />

            <button type="submit">
              Masuk Chat
            </button>

          </form>

          <p class="identity-note">
            Hanya Gmail yang tercatat sebagai anggota kelompok yang diterima
            yang dapat mengirim pesan.
          </p>

        </div>

        <!-- IDENTITAS BERHASIL -->
        <div
          v-else
          class="identity-success"
        >
          <span>✓</span>

          <div>
            <strong>{{ currentMember.name }}</strong>
            <small>
              {{ currentMember.role === 'creator' ? 'Pembuat Kelompok' : 'Anggota Kelompok' }}
            </small>
          </div>

          <button
            type="button"
            @click="senderEmail = ''; senderName = ''; successMessage = ''"
          >
            Ganti Identitas
          </button>
        </div>

        <!-- NOTIFIKASI -->
        <div
          v-if="errorMessage"
          class="chat-notice error-notice"
        >
          {{ errorMessage }}
        </div>

        <div
          v-if="successMessage"
          class="chat-notice success-notice"
        >
          {{ successMessage }}
        </div>

        <!-- RIWAYAT PESAN -->
        <div
          ref="messageContainer"
          class="message-area"
        >

          <div class="date-divider">
            <span>Riwayat Pesan</span>
          </div>

          <div
            v-if="messagesWithMine.length"
          >

            <div
              v-for="message in messagesWithMine"
              :key="message.id"
              class="message-row"
              :class="{ mine: message.mine }"
            >

              <div
                v-if="!message.mine"
                class="message-avatar"
              >
                {{ message.sender.charAt(0).toUpperCase() }}
              </div>

              <div class="message-content">

                <strong v-if="!message.mine">
                  {{ message.sender }}
                </strong>

                <div class="message-bubble">
                  <p>{{ message.text }}</p>

                  <small>
                    {{ message.time }}
                  </small>
                </div>

              </div>

            </div>

          </div>

          <!-- BELUM ADA PESAN -->
          <div
            v-else
            class="empty-chat"
          >
            <div>💬</div>

            <h3>Belum Ada Pesan</h3>

            <p>
              Mulai percakapan dengan anggota kelompokmu.
            </p>
          </div>

        </div>

        <!-- INFORMASI REALTIME -->
        <div class="typing-area">
          <small>
            Riwayat pesan tersimpan di browser ini. Sinkronisasi realtime belum aktif.
          </small>

          <button
            type="button"
            @click="refreshMessages"
          >
            ↻ Perbarui pesan
          </button>
        </div>

        <!-- INPUT PESAN -->
        <form
          class="message-input-area"
          @submit.prevent="sendMessage"
        >

          <input
            v-model="messageInput"
            type="text"
            placeholder="Tulis pesan untuk anggota kelompok..."
            autocomplete="off"
            :disabled="!isMember"
          />

          <button
            type="submit"
            :disabled="!isMember || !messageInput.trim()"
          >
            Kirim ↑
          </button>

        </form>

      </section>

    </main>

  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.group-chat-page {
  min-height: 100vh;
  background: #f5f7fb;
  color: #172033;
  font-family: Inter, Arial, sans-serif;
}

.chat-navbar {
  height: 75px;
  padding: 0 7%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: white;
  border-bottom: 1px solid #e8ebf1;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: #172033;
}

.brand-icon {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  background: #2563eb;
  color: white;
  font-size: 22px;
  font-weight: 800;
  border-radius: 12px;
}

.brand strong,
.brand small {
  display: block;
}

.brand strong {
  font-size: 16px;
  letter-spacing: 1px;
}

.brand small {
  margin-top: 3px;
  color: #8994a7;
  font-size: 10px;
}

.back-home,
.back-group {
  color: #53627b;
  font-size: 12px;
  text-decoration: none;
}

.chat-layout {
  max-width: 1200px;
  height: 700px;
  max-height: calc(100vh - 115px);
  min-height: 450px;
  margin: 22px auto;
  display: grid;
  grid-template-columns: 290px 1fr;
  background: white;
  border: 1px solid #e8ebf1;
  border-radius: 15px;
  overflow: hidden;
}

.group-sidebar {
  padding: 20px;
  border-right: 1px solid #edf0f4;
  overflow-y: auto;
}

.back-group {
  display: inline-block;
  margin-bottom: 25px;
}

.group-profile {
  text-align: center;
  padding-bottom: 23px;
  border-bottom: 1px solid #edf0f4;
}

.group-avatar {
  width: 65px;
  height: 65px;
  margin: auto;
  display: grid;
  place-items: center;
  background: #eaf1ff;
  color: #2563eb;
  border-radius: 18px;
  font-size: 25px;
  font-weight: 800;
}

.group-profile h2 {
  font-size: 16px;
  margin: 13px 0 5px;
  overflow-wrap: anywhere;
}

.group-profile p {
  color: #8994a7;
  font-size: 11px;
  margin: 0;
}

.member-summary {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  margin-top: 14px;
  font-size: 10px;
  color: #64748b;
}

.online-text {
  color: #8994a7;
}

.member-section {
  padding-top: 20px;
}

.member-section h3 {
  font-size: 12px;
  margin: 0 0 15px;
}

.member-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 15px;
}

.member-avatar,
.message-avatar {
  position: relative;
  width: 35px;
  height: 35px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #eaf1ff;
  color: #2563eb;
  font-size: 12px;
  font-weight: 700;
}

.member-info strong,
.member-info small {
  display: block;
  overflow-wrap: anywhere;
}

.member-info strong {
  font-size: 11px;
}

.member-info small {
  margin-top: 4px;
  color: #8994a7;
  font-size: 10px;
}

.empty-members {
  color: #8994a7;
  font-size: 11px;
}

.chat-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.chat-header {
  min-height: 76px;
  padding: 15px 23px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #edf0f4;
}

.chat-title h2 {
  font-size: 15px;
  margin: 0;
  overflow-wrap: anywhere;
}

.chat-title p {
  font-size: 10px;
  color: #8994a7;
  margin: 5px 0 0;
}

.chat-member-count {
  flex-shrink: 0;
  background: #eaf1ff;
  color: #2563eb;
  padding: 7px 10px;
  border-radius: 20px;
  font-size: 10px;
}

.identity-panel {
  margin: 15px 20px 0;
  padding: 15px;
  border: 1px solid #e3eaf8;
  background: #f8faff;
  border-radius: 10px;
}

.identity-panel h3 {
  font-size: 13px;
  margin: 0 0 6px;
}

.identity-panel > p {
  color: #64748b;
  font-size: 11px;
  line-height: 1.6;
  margin: 0;
}

.identity-form {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 8px;
  margin-top: 12px;
}

.identity-form input {
  min-width: 0;
  padding: 10px;
  border: 1px solid #e3e8f0;
  border-radius: 7px;
  outline: none;
  font-size: 11px;
}

.identity-form input:focus {
  border-color: #2563eb;
}

.identity-form button {
  padding: 0 13px;
  border: none;
  border-radius: 7px;
  background: #2563eb;
  color: white;
  font-size: 11px;
  cursor: pointer;
}

.identity-note {
  margin-top: 9px !important;
  font-size: 10px !important;
}

.identity-success {
  margin: 12px 20px 0;
  padding: 10px 13px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f0fdf4;
  border: 1px solid #dcfce7;
  border-radius: 9px;
}

.identity-success > span {
  color: #16a34a;
  font-weight: bold;
}

.identity-success div {
  flex: 1;
  min-width: 0;
}

.identity-success strong,
.identity-success small {
  display: block;
  overflow-wrap: anywhere;
}

.identity-success strong {
  font-size: 11px;
}

.identity-success small {
  margin-top: 3px;
  color: #64748b;
  font-size: 10px;
}

.identity-success button {
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 10px;
  cursor: pointer;
}

.chat-notice {
  margin: 10px 20px 0;
  padding: 9px 12px;
  border-radius: 7px;
  font-size: 11px;
}

.error-notice {
  color: #b91c1c;
  background: #fef2f2;
}

.success-notice {
  color: #15803d;
  background: #f0fdf4;
}

.message-area {
  flex: 1;
  min-height: 0;
  padding: 22px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.date-divider {
  align-self: center;
  color: #9aa4b5;
  font-size: 10px;
  margin-bottom: 5px;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 9px;
  margin-bottom: 18px;
}

.message-row.mine {
  justify-content: flex-end;
}

.message-content {
  max-width: 75%;
}

.message-content > strong {
  display: block;
  font-size: 10px;
  margin-bottom: 6px;
  color: #64748b;
}

.message-bubble {
  padding: 11px 13px 7px;
  background: #f0f2f6;
  border-radius: 12px 12px 12px 3px;
}

.mine .message-bubble {
  background: #2563eb;
  color: white;
  border-radius: 12px 12px 3px 12px;
}

.message-bubble p {
  font-size: 12px;
  line-height: 1.6;
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.message-bubble small {
  display: block;
  text-align: right;
  margin-top: 5px;
  font-size: 9px;
  opacity: 0.7;
}

.empty-chat {
  margin: auto;
  text-align: center;
  color: #8994a7;
}

.empty-chat div {
  font-size: 35px;
}

.empty-chat h3 {
  margin-top: 12px;
  color: #334155;
  font-size: 14px;
}

.empty-chat p {
  margin-top: 6px;
  font-size: 11px;
}

.typing-area {
  min-height: 35px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 22px;
  color: #9aa4b5;
  font-size: 10px;
}

.typing-area button {
  border: none;
  background: transparent;
  color: #2563eb;
  font-size: 10px;
  cursor: pointer;
}

.message-input-area {
  display: flex;
  gap: 10px;
  padding: 15px 20px;
  border-top: 1px solid #edf0f4;
}

.message-input-area input {
  flex: 1;
  min-width: 0;
  border: 1px solid #e3e8f0;
  border-radius: 9px;
  padding: 12px;
  outline: none;
  font-size: 12px;
}

.message-input-area input:focus {
  border-color: #2563eb;
}

.message-input-area input:disabled {
  background: #f1f5f9;
  cursor: not-allowed;
}

.message-input-area button {
  border: none;
  border-radius: 9px;
  padding: 0 18px;
  background: #2563eb;
  color: white;
  font-size: 12px;
  cursor: pointer;
}

.message-input-area button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.loading-state,
.empty-state {
  max-width: 600px;
  margin: 100px auto;
  padding: 30px;
  text-align: center;
  color: #64748b;
}

.empty-state h2 {
  color: #172033;
  font-size: 20px;
  font-weight: bold;
}

.empty-state p {
  margin: 10px 0;
  font-size: 13px;
}

.empty-state a {
  display: inline-block;
  margin-top: 15px;
  color: #2563eb;
  font-size: 13px;
}

@media (max-width: 700px) {
  .chat-navbar {
    padding: 0 15px;
  }

  .chat-layout {
    margin: 10px;
    height: calc(100vh - 100px);
    max-height: none;
    grid-template-columns: 95px 1fr;
  }

  .group-sidebar {
    padding: 10px;
  }

  .group-profile h2 {
    font-size: 11px;
  }

  .group-profile p,
  .member-summary,
  .back-group {
    font-size: 9px;
  }

  .member-item {
    flex-direction: column;
    text-align: center;
    gap: 4px;
  }

  .member-info strong {
    font-size: 9px;
    overflow-wrap: anywhere;
  }

  .member-section h3 {
    font-size: 10px;
    text-align: center;
  }

  .chat-header {
    padding: 12px;
  }

  .chat-title h2 {
    font-size: 12px;
  }

  .message-area {
    padding: 12px 8px;
  }

  .message-content {
    max-width: 90%;
  }

  .message-input-area {
    padding: 10px 8px;
    gap: 5px;
  }

  .message-input-area input {
    font-size: 10px;
    padding: 10px 7px;
  }

  .message-input-area button {
    padding: 0 10px;
  }

  .identity-panel {
    margin: 10px;
    padding: 10px;
  }

  .identity-form {
    grid-template-columns: 1fr;
  }

  .identity-form button {
    padding: 10px;
  }

  .identity-success {
    margin: 10px;
  }

  .typing-area {
    padding: 5px 8px;
    font-size: 9px;
  }
}
</style>
