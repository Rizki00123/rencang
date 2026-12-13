
<script setup>
import {
  computed,
  ref,
  nextTick,
  onMounted,
  onUnmounted,
  watch,
} from 'vue'

import { useRoute, RouterLink } from 'vue-router'

import {
  getGroupById,
  getGroupMessages,
  sendGroupMessage,
  getCurrentProfile,
  subscribeToGroupMessages,
} from '../services/rencangService'

const route = useRoute()

const messageInput = ref('')
const messageContainer = ref(null)

const group = ref(null)
const messages = ref([])
const profile = ref(null)

const loading = ref(true)
const sending = ref(false)

const errorMessage = ref('')
const successMessage = ref('')

let unsubscribeMessages = null

// Anggota yang sudah disetujui
const approvedMembers = computed(() => {
  return (group.value?.members || []).filter(
    member => member.status === 'approved'
  )
})

const memberCount = computed(() => approvedMembers.value.length)

// Identitas akun yang sedang login
const currentMember = computed(() => {
  return approvedMembers.value.find(member => {
    const memberId = member.userId ?? member.user_id
    return String(memberId) === String(profile.value?.id)
  })
})

// Format waktu pesan
function formatTime(date) {
  if (!date) return ''

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) return ''

  return parsedDate.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Format tanggal pesan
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

// Mengurutkan pesan berdasarkan waktu
function sortMessages(data) {
  return [...(data || [])].sort((a, b) => {
    const dateA = new Date(a.createdAt ?? a.created_at ?? 0).getTime()
    const dateB = new Date(b.createdAt ?? b.created_at ?? 0).getTime()

    return dateA - dateB
  })
}

// Menentukan pesan milik akun sendiri atau anggota lain
const messagesWithMine = computed(() => {
  const myId = profile.value?.id

  const result = messages.value.map(message => {
    const senderId = message.senderId ?? message.sender_id
    const senderName = message.senderName ?? message.sender_name
    const createdAt = message.createdAt ?? message.created_at
    const content = message.content ?? ''

    const mine = Boolean(
      myId &&
      senderId &&
      String(senderId).toLowerCase() ===
        String(myId).toLowerCase()
    )

    return {
      ...message,
      mine,
      sender: senderName || 'Anggota',
      senderId,
      text: content,
      time: formatTime(createdAt),
      date: formatDate(createdAt),
    }
  })

  // Diagnostik: periksa identitas setiap pengirim di Console
  console.table(
    result.map(message => ({
      sender: message.sender,
      senderId: message.senderId,
      myId,
      mine: message.mine,
    }))
  )

  return result
})

// Mengubah nama menjadi inisial avatar
function getInitials(name) {
  if (!name) return 'A'

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('')
}

// Menggulir chat ke pesan paling bawah
async function scrollToBottom() {
  await nextTick()

  if (messageContainer.value) {
    messageContainer.value.scrollTop =
      messageContainer.value.scrollHeight
  }
}

// Mengambil data kelompok dan pesan
async function loadGroupData() {
  loading.value = true
  errorMessage.value = ''

  try {
    profile.value = await getCurrentProfile()

    const groupId = route.params.id

    group.value = await getGroupById(groupId)

    if (!group.value) {
      messages.value = []
      errorMessage.value = 'Kelompok tidak ditemukan.'
      return
    }

    const data = await getGroupMessages(groupId)

    messages.value = sortMessages(data)

    console.log('PROFILE ID:', profile.value?.id)
    console.log('JUMLAH PESAN:', messages.value.length)

    await scrollToBottom()
  } catch (error) {
    console.error('Gagal memuat grup chat:', error)

    errorMessage.value =
      error.message || 'Gagal memuat data grup chat.'
  } finally {
    loading.value = false
  }
}

// Mengirim pesan
async function sendMessage() {
  const content = messageInput.value.trim()

  if (!content || sending.value) return

  if (!profile.value?.id) {
    errorMessage.value = 'Silakan login terlebih dahulu.'
    return
  }

  sending.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const newMessage = await sendGroupMessage(
      route.params.id,
      content
    )

    // Tambahkan pesan jika belum diterima melalui realtime
    const newId = newMessage.id

    const alreadyExists = messages.value.some(
      message => String(message.id) === String(newId)
    )

    if (!alreadyExists) {
      messages.value = sortMessages([
        ...messages.value,
        newMessage,
      ])
    }

    messageInput.value = ''

    await scrollToBottom()
  } catch (error) {
    console.error('Gagal mengirim pesan:', error)

    errorMessage.value =
      error.message || 'Pesan gagal dikirim.'
  } finally {
    sending.value = false
  }
}

// Memuat ulang pesan
async function refreshMessages() {
  try {
    const data = await getGroupMessages(route.params.id)
    messages.value = sortMessages(data)

    await scrollToBottom()
  } catch (error) {
    console.error('Gagal memperbarui pesan:', error)
  }
}

// Menghubungkan realtime Supabase
function connectRealtime() {
  if (unsubscribeMessages) {
    unsubscribeMessages()
    unsubscribeMessages = null
  }

  const groupId = route.params.id

  if (!groupId) return

  unsubscribeMessages = subscribeToGroupMessages(
    groupId,
    newMessage => {
      const alreadyExists = messages.value.some(
        message => String(message.id) === String(newMessage.id)
      )

      if (!alreadyExists) {
        messages.value = sortMessages([
          ...messages.value,
          newMessage,
        ])

        scrollToBottom()
      }
    }
  )
}

// Muat ulang ketika ID kelompok berubah
watch(
  () => route.params.id,
  async () => {
    if (unsubscribeMessages) {
      unsubscribeMessages()
      unsubscribeMessages = null
    }

    await loadGroupData()
    connectRealtime()
  }
)

onMounted(async () => {
  await loadGroupData()
  connectRealtime()
})

onUnmounted(() => {
  if (unsubscribeMessages) {
    unsubscribeMessages()
    unsubscribeMessages = null
  }
})
</script>

<template>
  <div class="chat-page">
    <!-- Loading -->
    <div v-if="loading" class="loading-container">
      <div class="loader"></div>
      <p>Memuat percakapan...</p>
    </div>

    <template v-else>
      <div v-if="errorMessage" class="alert alert-error">
        {{ errorMessage }}
      </div>

      <div v-if="successMessage" class="alert alert-success">
        {{ successMessage }}
      </div>

      <div v-if="group" class="chat-layout">
        <!-- Sidebar informasi kelompok -->
        <aside class="group-sidebar">
          <div class="sidebar-top">
            <RouterLink
  to="/my-groups"
  class="back-link"
>
  ← Kembali ke Kelompok
</RouterLink>
          </div>

          <div class="group-information">
            <div class="group-icon">
              {{ getInitials(group.name || group.title || 'Kelompok') }}
            </div>

            <h2>{{ group.name || group.title || 'Kelompok RENCANG' }}</h2>

            <p class="group-description">
              {{ group.description || 'Ruang diskusi anggota kelompok.' }}
            </p>

            <div class="member-total">
              <span>Anggota kelompok</span>
              <strong>{{ memberCount }}</strong>
            </div>
          </div>

          <div class="members-section">
            <h3>Anggota Kelompok</h3>

            <div
              v-for="member in approvedMembers"
              :key="member.userId || member.user_id || member.email"
              class="member-item"
            >
              <div class="member-avatar">
                {{ getInitials(member.name || member.full_name || member.email) }}
              </div>

              <div class="member-information">
                <strong>
                  {{ member.name || member.full_name || 'Anggota' }}
                </strong>

                <span>
                  {{
                    String(member.userId ?? member.user_id) ===
                    String(profile?.id)
                      ? 'Anda'
                      : 'Anggota'
                  }}
                </span>
              </div>
            </div>

            <p
              v-if="approvedMembers.length === 0"
              class="empty-members"
            >
              Belum ada anggota yang terdaftar.
            </p>
          </div>
        </aside>

        <!-- Bagian utama chat -->
        <main class="chat-main">
          <header class="chat-header">
            <div class="header-avatar">
              {{ getInitials(group.name || group.title || 'Kelompok') }}
            </div>

            <div class="header-information">
              <h1>{{ group.name || group.title || 'Chat Kelompok' }}</h1>
              <p>{{ memberCount }} anggota kelompok</p>
            </div>

            <div class="online-indicator">
              <span></span>
              Ruang diskusi
            </div>
          </header>

          <!-- Area percakapan -->
          <section
            ref="messageContainer"
            class="message-area"
          >
            <div v-if="messagesWithMine.length === 0" class="empty-chat">
              <div class="empty-chat-icon">💬</div>
              <h3>Belum ada percakapan</h3>
              <p>Mulai diskusi dengan mengirim pesan pertama.</p>
            </div>

            <div
              v-for="message in messagesWithMine"
              :key="message.id"
              class="message-row"
              :class="message.mine ? 'message-mine' : 'message-other'"
            >
              <!-- Avatar anggota lain -->
              <div
                v-if="!message.mine"
                class="message-avatar"
              >
                {{ getInitials(message.sender) }}
              </div>

              <div class="message-content">
                <!-- Nama anggota lain -->
                <div
                  v-if="!message.mine"
                  class="sender-name"
                >
                  {{ message.sender }}
                </div>

                <!-- Bubble pesan -->
                <div
                  class="message-bubble"
                  :class="message.mine ? 'bubble-mine' : 'bubble-other'"
                >
                  <p>{{ message.text }}</p>

                  <div
                    class="message-time"
                    :class="message.mine ? 'time-mine' : 'time-other'"
                  >
                    {{ message.time }}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Form input pesan -->
          <form
            class="message-form"
            @submit.prevent="sendMessage"
          >
            <input
              v-model="messageInput"
              type="text"
              placeholder="Tulis pesan..."
              autocomplete="off"
              :disabled="sending"
            />

            <button
              type="submit"
              :disabled="!messageInput.trim() || sending"
            >
              <span v-if="sending">Mengirim...</span>
              <span v-else>Kirim</span>
            </button>
          </form>
        </main>
      </div>

      <div v-else-if="!errorMessage" class="empty-chat">
        Kelompok tidak ditemukan.
      </div>
    </template>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.chat-page {
  min-height: 100vh;
  padding: 24px;
  background: #f4f6fb;
  color: #1e293b;
}

.chat-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 20px;
  max-width: 1500px;
  height: calc(100vh - 48px);
  min-height: 550px;
  margin: 0 auto;
}

/* Sidebar */

.group-sidebar {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid #e5eaf2;
  border-radius: 16px;
}

.sidebar-top {
  padding: 20px;
  border-bottom: 1px solid #edf0f5;
}

.back-link {
  color: #2563eb;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.group-information {
  padding: 24px 20px;
  text-align: center;
  border-bottom: 1px solid #edf0f5;
}

.group-icon,
.header-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  margin: 0 auto 12px;
  border-radius: 16px;
  background: #e8efff;
  color: #2563eb;
  font-size: 20px;
  font-weight: 700;
}

.group-information h2 {
  margin: 0 0 8px;
  font-size: 17px;
}

.group-description {
  margin: 0;
  color: #64748b;
  font-size: 12px;
  line-height: 1.6;
}

.member-total {
  display: flex;
  justify-content: space-between;
  margin-top: 20px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 9px;
  font-size: 12px;
}

.member-total span {
  color: #64748b;
}

.member-total strong {
  color: #2563eb;
}

.members-section {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.members-section h3 {
  margin: 0 0 16px;
  font-size: 14px;
}

.member-item {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 16px;
}

.member-avatar,
.message-avatar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #e8efff;
  color: #2563eb;
  font-size: 12px;
  font-weight: 700;
}

.member-information {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.member-information strong {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-information span {
  color: #94a3b8;
  font-size: 11px;
}

.empty-members {
  color: #94a3b8;
  font-size: 12px;
}

/* Main chat */

.chat-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid #e5eaf2;
  border-radius: 16px;
}

.chat-header {
  display: flex;
  align-items: center;
  gap: 13px;
  min-height: 78px;
  padding: 14px 22px;
  border-bottom: 1px solid #edf0f5;
}

.chat-header .header-avatar {
  width: 44px;
  height: 44px;
  margin: 0;
  border-radius: 12px;
  font-size: 15px;
}

.header-information {
  flex: 1;
  min-width: 0;
}

.header-information h1 {
  margin: 0 0 5px;
  font-size: 16px;
}

.header-information p {
  margin: 0;
  color: #94a3b8;
  font-size: 12px;
}

.online-indicator {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #64748b;
  font-size: 11px;
}

.online-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #22c55e;
}

/* Message area */

.message-area {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  padding: 24px;
  background: #f8fafc;
}

.message-row {
  display: flex;
  align-items: flex-end;
  gap: 9px;
  width: 100%;
}

.message-other {
  justify-content: flex-start;
}

.message-mine {
  justify-content: flex-end;
}

.message-content {
  display: flex;
  flex-direction: column;
  max-width: min(72%, 550px);
  min-width: 0;
}

.message-mine .message-content {
  align-items: flex-end;
}

.message-other .message-content {
  align-items: flex-start;
}

.message-avatar {
  width: 34px;
  height: 34px;
  margin-bottom: 3px;
  background: #e2e8f0;
  color: #475569;
}

.sender-name {
  margin: 0 0 6px 4px;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
}

.message-bubble {
  padding: 11px 14px 8px;
  border-radius: 15px;
  overflow-wrap: anywhere;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

.bubble-mine {
  color: #ffffff;
  background: #2563eb;
  border-bottom-right-radius: 4px;
}

.bubble-other {
  color: #334155;
  background: #e9edf3;
  border-bottom-left-radius: 4px;
}

.message-bubble p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.message-time {
  margin-top: 5px;
  font-size: 10px;
  text-align: right;
}

.time-mine {
  color: rgba(255, 255, 255, 0.78);
}

.time-other {
  color: #94a3b8;
}

/* Empty state */

.empty-chat {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #64748b;
  text-align: center;
}

.empty-chat-icon {
  margin-bottom: 12px;
  font-size: 40px;
}

.empty-chat h3 {
  margin: 0 0 7px;
  color: #334155;
  font-size: 16px;
}

.empty-chat p {
  margin: 0;
  font-size: 13px;
}

/* Input */

.message-form {
  display: flex;
  gap: 12px;
  padding: 17px 20px;
  border-top: 1px solid #edf0f5;
  background: #ffffff;
}

.message-form input {
  flex: 1;
  min-width: 0;
  height: 44px;
  padding: 0 15px;
  border: 1px solid #dce3ed;
  border-radius: 10px;
  outline: none;
  background: #f8fafc;
  color: #1e293b;
  font-size: 13px;
}

.message-form input:focus {
  border-color: #2563eb;
  background: #ffffff;
}

.message-form button {
  min-width: 90px;
  padding: 0 18px;
  border: none;
  border-radius: 10px;
  background: #2563eb;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.message-form button:hover:not(:disabled) {
  background: #1d4ed8;
}

.message-form button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

/* Alert dan loading */

.alert {
  max-width: 1500px;
  margin: 0 auto 15px;
  padding: 12px 15px;
  border-radius: 9px;
  font-size: 13px;
}

.alert-error {
  background: #fee2e2;
  color: #b91c1c;
}

.alert-success {
  background: #dcfce7;
  color: #15803d;
}

.loading-container {
  display: flex;
  min-height: 70vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #64748b;
  font-size: 13px;
}

.loader {
  width: 32px;
  height: 32px;
  border: 3px solid #dbeafe;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Responsive tablet dan handphone */

@media (max-width: 900px) {
  .chat-page {
    padding: 12px;
  }

  .chat-layout {
    grid-template-columns: 1fr;
    height: calc(100vh - 24px);
    min-height: 500px;
  }

  .group-sidebar {
    display: none;
  }
}

@media (max-width: 600px) {
  .chat-page {
    padding: 0;
  }

  .chat-layout {
    height: 100dvh;
    min-height: 0;
    gap: 0;
  }

  .chat-main {
    border: none;
    border-radius: 0;
  }

  .chat-header {
    min-height: 68px;
    padding: 12px 15px;
  }

  .online-indicator {
    display: none;
  }

  .message-area {
    gap: 15px;
    padding: 18px 12px;
  }

  .message-content {
    max-width: 82%;
  }

  .message-form {
    gap: 8px;
    padding: 12px;
  }

  .message-form button {
    min-width: 70px;
    padding: 0 12px;
  }
}
</style>
