
<script setup>
import { computed, ref, nextTick, watch } from 'vue'

const activeTab = ref('Semua')
const search = ref('')
const activeId = ref(2)
const newMessage = ref('')
const messageContainer = ref(null)

const conversations = ref([
  {
    id: 1,
    name: 'Andi Saputra',
    type: 'Personal',
    online: true,
    avatar: 'A',
    preview: 'Halo, bagaimana proyeknya?',
    messages: [
      { id: 1, sender: 'them', text: 'Halo! Bagaimana proyek RENCANG kita?', time: '19.20' },
      { id: 2, sender: 'me', text: 'Sedang dikerjakan. Bagian frontend sudah mulai.', time: '19.22' },
      { id: 3, sender: 'them', text: 'Bagus, nanti kita diskusikan lagi.', time: '19.23' }
    ]
  },
  {
    id: 2,
    name: 'Kelompok Web Development',
    type: 'Grup',
    online: true,
    avatar: 'W',
    preview: 'Budi: Sudah saya kirim.',
    members: 5,
    messages: [
      { id: 1, sender: 'them', author: 'Budi', avatar: 'B', text: 'Desain halaman sudah saya kirim.', time: '18.30' },
      { id: 2, sender: 'me', text: 'Baik, nanti saya periksa.', time: '18.35' },
      { id: 3, sender: 'them', author: 'Andi', avatar: 'A', text: 'Jangan lupa kita diskusi besok.', time: '18.40' }
    ]
  },
  {
    id: 3,
    name: 'Siti Nurhaliza',
    type: 'Personal',
    online: false,
    avatar: 'S',
    preview: 'Terima kasih!',
    messages: [
      { id: 1, sender: 'them', text: 'Terima kasih sudah membantu.', time: '17.45' }
    ]
  }
])

// Hanya menampilkan percakapan grup sebagai percakapan aktif
const groupConversations = computed(() =>
  conversations.value.filter(item => item.type === 'Grup')
)

const activeConversation = computed(() =>
  groupConversations.value.find(item => item.id === activeId.value)
)

const filteredConversations = computed(() => {
  return groupConversations.value.filter(item => {
    const matchesTab =
      activeTab.value === 'Semua' ||
      activeTab.value === 'Grup'

    return matchesTab &&
      item.name.toLowerCase().includes(search.value.toLowerCase())
  })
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

// Mengirim pesan
async function sendMessage() {
  const text = newMessage.value.trim()

  if (!text || !activeConversation.value) return

  const now = new Date()

  const time = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })

  activeConversation.value.messages.push({
    id: Date.now(),
    sender: 'me',
    text,
    time
  })

  activeConversation.value.preview = `Anda: ${text}`

  newMessage.value = ''

  await scrollToBottom()
}

// Menggulir otomatis ke pesan terakhir
async function scrollToBottom() {
  await nextTick()

  if (messageContainer.value) {
    messageContainer.value.scrollTop =
      messageContainer.value.scrollHeight
  }
}

// Ketika berpindah grup
watch(activeId, () => {
  scrollToBottom()
})

// Menghitung jumlah pesan
const totalMessages = computed(() =>
  groupConversations.value.reduce(
    (total, item) => total + item.messages.length,
    0
  )
)
</script>

<template>
  <div class="chat-page">

    <!-- Header -->
    <header class="topbar">
      <div class="brand">
        <div class="brand-icon">R</div>

        <div>
          <h1>RENCANG</h1>
          <p>Temukan Teman, Wujudkan Karya</p>
        </div>
      </div>

      <a class="back-link" href="/">
        <span>←</span>
        Kembali ke Beranda
      </a>
    </header>

    <!-- Main -->
    <main class="chat-container">

      <!-- Sidebar -->
      <aside class="sidebar">

        <div class="sidebar-heading">
          <div>
            <h2>Pesan Grup</h2>
            <p>Ruang diskusi kelompok</p>
          </div>

          <span class="message-count">
            {{ groupConversations.length }}
          </span>
        </div>

        <!-- Search -->
        <div class="search-box">
          <span>⌕</span>

          <input
            v-model="search"
            placeholder="Cari kelompok..."
          />
        </div>

        <!-- Tabs -->
        <div class="tabs">
          <button
            v-for="tab in ['Semua', 'Grup']"
            :key="tab"
            :class="{ selected: activeTab === tab }"
            @click="activeTab = tab"
          >
            {{ tab }}
          </button>
        </div>

        <!-- Conversation List -->
        <div class="conversation-list">

          <button
            v-for="item in filteredConversations"
            :key="item.id"
            class="conversation"
            :class="{ active: activeId === item.id }"
            @click="activeId = item.id"
          >
            <div class="avatar group-avatar">
              <span>{{ item.avatar }}</span>

              <span
                v-if="item.online"
                class="online-dot"
              ></span>
            </div>

            <div class="conversation-info">

              <div class="conversation-title">
                <strong>{{ item.name }}</strong>
                <span>Grup</span>
              </div>

              <p>{{ item.preview }}</p>

            </div>
          </button>

          <div
            v-if="filteredConversations.length === 0"
            class="empty-list"
          >
            <span>💬</span>
            <p>Kelompok tidak ditemukan.</p>
          </div>

        </div>

        <div class="sidebar-footer">
          <span class="footer-dot"></span>
          {{ totalMessages }} pesan dalam grup
        </div>

      </aside>

      <!-- Chat Panel -->
      <section
        v-if="activeConversation"
        class="chat-panel"
      >

        <!-- Chat Header -->
        <div class="chat-header">

          <div class="header-group-icon">
            {{ activeConversation.avatar }}
          </div>

          <div class="chat-user">
            <h3>{{ activeConversation.name }}</h3>

            <p>
              Grup · {{ activeConversation.members }} anggota
            </p>
          </div>

          <button
            class="more-button"
            title="Informasi grup"
          >
            ⋮
          </button>

        </div>

        <!-- Messages -->
        <div
          ref="messageContainer"
          class="messages"
        >

          <div class="date-label">
            <span>Riwayat Percakapan</span>
          </div>

          <div
            v-for="message in activeConversation.messages"
            :key="message.id"
            class="message-row"
            :class="message.sender === 'me' ? 'mine' : 'theirs'"
          >

            <!-- Avatar anggota lain -->
            <div
              v-if="message.sender !== 'me'"
              class="message-avatar"
            >
              {{ message.avatar || getInitials(message.author) }}
            </div>

            <div class="message-content">

              <!-- Nama pengirim -->
              <strong
                v-if="message.sender !== 'me' && message.author"
                class="message-author"
              >
                {{ message.author }}
              </strong>

              <!-- Bubble -->
              <div class="message-bubble">

                <p>{{ message.text }}</p>

                <div class="message-meta">
                  <span>{{ message.time }}</span>

                  <span
                    v-if="message.sender === 'me'"
                    class="message-check"
                  >
                    ✓✓
                  </span>
                </div>

              </div>

            </div>

          </div>

          <div
            v-if="activeConversation.messages.length === 0"
            class="empty-messages"
          >
            <div>💬</div>
            <h3>Belum ada percakapan</h3>
            <p>Mulai diskusi dengan anggota kelompok.</p>
          </div>

        </div>

        <!-- Message Input -->
        <form
          class="message-form"
          @submit.prevent="sendMessage"
        >

          <button
            type="button"
            class="attachment-button"
            title="Lampiran"
            disabled
          >
            +
          </button>

          <input
            v-model="newMessage"
            placeholder="Ketik pesan..."
            autocomplete="off"
          />

          <button
            type="submit"
            class="send-button"
            :disabled="!newMessage.trim()"
          >
            <span>Kirim</span>
            <span class="send-icon">➤</span>
          </button>

        </form>

      </section>

      <!-- Empty Panel -->
      <section
        v-else
        class="chat-panel empty-panel"
      >
        <div class="empty-icon">💬</div>

        <h3>Pilih kelompok</h3>

        <p>
          Pilih salah satu kelompok untuk melihat percakapan.
        </p>
      </section>

    </main>

    <footer class="footer">
      RENCANG © 2026 · Ruang kolaborasi mahasiswa
    </footer>

  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.chat-page {
  min-height: 100vh;
  background: #f3f5f9;
  color: #172033;
  font-family: Inter, Arial, sans-serif;
}

/* TOPBAR */

.topbar {
  height: 72px;
  padding: 0 7%;
  background: white;
  border-bottom: 1px solid #e8ebf1;

  display: flex;
  align-items: center;
  justify-content: space-between;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;

  display: grid;
  place-items: center;

  background: #2563eb;
  color: white;

  font-size: 22px;
  font-weight: 800;
}

.brand h1 {
  font-size: 17px;
  margin: 0;
  letter-spacing: 1px;
}

.brand p {
  margin: 3px 0 0;
  color: #8490a5;
  font-size: 11px;
}

.back-link {
  display: flex;
  align-items: center;
  gap: 7px;

  color: #53627b;
  text-decoration: none;
  font-size: 13px;
}

.back-link:hover {
  color: #2563eb;
}

/* CHAT CONTAINER */

.chat-container {
  max-width: 1250px;
  height: 720px;
  max-height: calc(100vh - 120px);
  min-height: 480px;

  margin: 24px auto;

  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);

  background: white;
  border: 1px solid #e7eaf0;
  border-radius: 17px;
  overflow: hidden;

  box-shadow: 0 8px 30px rgba(30, 41, 59, 0.05);
}

/* SIDEBAR */

.sidebar {
  border-right: 1px solid #edf0f4;

  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sidebar-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 23px 20px 17px;
}

.sidebar-heading h2 {
  margin: 0;
  font-size: 19px;
}

.sidebar-heading p {
  margin: 5px 0 0;
  color: #94a0b2;
  font-size: 11px;
}

.message-count {
  background: #eaf1ff;
  color: #2563eb;

  padding: 5px 10px;
  border-radius: 20px;

  font-size: 11px;
  font-weight: 700;
}

/* SEARCH */

.search-box {
  margin: 0 16px 16px;
  padding: 11px 13px;

  display: flex;
  gap: 10px;
  align-items: center;

  background: #f5f7fa;
  border: 1px solid #edf0f4;
  border-radius: 10px;

  color: #8490a5;
}

.search-box span {
  font-size: 20px;
}

.search-box input {
  border: 0;
  outline: 0;
  width: 100%;
  background: transparent;
  font-size: 12px;
}

.search-box input:focus {
  outline: none;
}

/* TABS */

.tabs {
  display: flex;
  padding: 0 16px 13px;
  gap: 8px;
}

.tabs button {
  border: 0;
  background: #f4f6fa;
  color: #68758a;

  border-radius: 8px;
  padding: 8px 15px;

  font-size: 11px;
  cursor: pointer;
  transition: 0.2s;
}

.tabs button.selected {
  background: #eaf1ff;
  color: #2563eb;
  font-weight: 700;
}

/* CONVERSATION LIST */

.conversation-list {
  flex: 1;
  overflow-y: auto;
}

.conversation {
  width: 100%;

  display: flex;
  align-items: center;
  gap: 12px;

  border: 0;
  border-left: 3px solid transparent;
  background: white;

  padding: 15px 17px;
  text-align: left;

  cursor: pointer;
  transition: 0.2s;
}

.conversation:hover {
  background: #f8faff;
}

.conversation.active {
  background: #eef4ff;
  border-left-color: #2563eb;
}

.avatar {
  flex-shrink: 0;
  position: relative;

  width: 46px;
  height: 46px;

  display: grid;
  place-items: center;

  border-radius: 50%;
  background: #e7edff;
  color: #315ac4;

  font-weight: 700;
}

.group-avatar {
  border-radius: 15px;
  background: linear-gradient(135deg, #dbeafe, #e9e8ff);
}

.online-dot {
  position: absolute;
  width: 11px;
  height: 11px;

  right: -1px;
  bottom: -1px;

  border: 2px solid white;
  border-radius: 50%;
  background: #22c55e;
}

.conversation-info {
  min-width: 0;
  flex: 1;
}

.conversation-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}

.conversation-title strong {
  font-size: 12px;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.conversation-title span {
  color: #2563eb;
  font-size: 10px;
}

.conversation-info p {
  margin: 6px 0 0;
  color: #8994a7;
  font-size: 11px;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-list {
  padding: 35px 10px;
  text-align: center;
  color: #94a3b8;
}

.empty-list span {
  font-size: 30px;
}

.empty-list p {
  font-size: 12px;
}

.sidebar-footer {
  padding: 15px 18px;
  border-top: 1px solid #edf0f4;

  color: #94a3b8;
  font-size: 11px;
}

.footer-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  margin-right: 5px;

  border-radius: 50%;
  background: #22c55e;
}

/* CHAT PANEL */

.chat-panel {
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
}

/* HEADER CHAT */

.chat-header {
  min-height: 76px;
  padding: 0 23px;

  background: white;
  border-bottom: 1px solid #edf0f4;

  display: flex;
  align-items: center;
  gap: 13px;
}

.header-group-icon {
  width: 45px;
  height: 45px;

  display: grid;
  place-items: center;

  border-radius: 14px;
  background: #e7edff;
  color: #315ac4;

  font-size: 17px;
  font-weight: 700;
}

.chat-user {
  flex: 1;
  min-width: 0;
}

.chat-user h3 {
  font-size: 14px;
  margin: 0;
}

.chat-user p {
  font-size: 11px;
  color: #929caf;
  margin: 5px 0 0;
}

.more-button {
  width: 35px;
  height: 35px;

  border: 0;
  border-radius: 50%;
  background: transparent;

  color: #718096;
  font-size: 21px;
  cursor: pointer;
}

.more-button:hover {
  background: #f1f5f9;
}

/* MESSAGE AREA */

.messages {
  flex: 1;
  min-height: 0;

  padding: 24px;
  overflow-y: auto;

  display: flex;
  flex-direction: column;
  gap: 17px;

  background-color: #f4f6fa;
  background-image: radial-gradient(#dce3ee 0.7px, transparent 0.7px);
  background-size: 20px 20px;
}

.date-label {
  align-self: center;
  margin-bottom: 8px;
}

.date-label span {
  display: inline-block;

  padding: 7px 13px;
  border-radius: 20px;

  background: white;
  color: #8994a7;

  font-size: 10px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

/* MESSAGE ROW */

.message-row {
  width: 100%;
  display: flex;
  align-items: flex-end;
  gap: 9px;
}

.message-row.mine {
  justify-content: flex-end;
}

.message-row.theirs {
  justify-content: flex-start;
}

.message-avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;

  display: grid;
  place-items: center;

  border-radius: 50%;
  background: #dce7fa;
  color: #315ac4;

  font-size: 11px;
  font-weight: 700;
}

.message-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;

  max-width: min(75%, 520px);
  min-width: 0;
}

.message-row.mine .message-content {
  align-items: flex-end;
}

.message-author {
  margin: 0 0 5px 5px;

  color: #2563eb;
  font-size: 11px;
  font-weight: 700;
}

/* MESSAGE BUBBLE */

.message-bubble {
  padding: 11px 14px 8px;
  border-radius: 15px;

  background: white;
  color: #334155;

  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}

.theirs .message-bubble {
  border-bottom-left-radius: 4px;
}

.mine .message-bubble {
  background: #2563eb;
  color: white;

  border-bottom-right-radius: 4px;
}

.message-bubble p {
  margin: 0;

  font-size: 13px;
  line-height: 1.6;

  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.message-meta {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;

  margin-top: 5px;

  font-size: 9px;
  opacity: 0.72;
}

.message-check {
  color: #bfdbfe;
  font-weight: 700;
}

/* EMPTY MESSAGES */

.empty-messages {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  text-align: center;
  color: #94a3b8;
}

.empty-messages div {
  font-size: 38px;
}

.empty-messages h3 {
  margin-bottom: 5px;
  color: #334155;
  font-size: 15px;
}

.empty-messages p {
  font-size: 12px;
}

/* INPUT MESSAGE */

.message-form {
  min-height: 75px;
  padding: 13px 18px;

  display: flex;
  align-items: center;
  gap: 10px;

  background: white;
  border-top: 1px solid #edf0f4;
}

.attachment-button {
  width: 38px;
  height: 38px;
  flex-shrink: 0;

  border: 0;
  border-radius: 50%;

  background: #f1f5f9;
  color: #64748b;

  font-size: 23px;
}

.attachment-button:disabled {
  opacity: 0.7;
}

.message-form input {
  flex: 1;
  min-width: 0;
  height: 43px;

  padding: 0 15px;

  border: 1px solid #e5eaf1;
  border-radius: 24px;

  outline: none;
  background: #f8fafc;

  font-size: 12px;
}

.message-form input:focus {
  border-color: #93b4ff;
  background: white;
}

.send-button {
  min-width: 85px;
  height: 42px;

  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  border: 0;
  border-radius: 22px;

  background: #2563eb;
  color: white;

  padding: 0 15px;

  font-size: 12px;
  font-weight: 600;
  cursor: pointer;

  transition: 0.2s;
}

.send-button:hover:not(:disabled) {
  background: #1d4ed8;
}

.send-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.send-icon {
  font-size: 14px;
}

/* EMPTY PANEL */

.empty-panel {
  justify-content: center;
  align-items: center;
  text-align: center;
  color: #8994a7;
}

.empty-panel h3 {
  color: #172033;
}

.empty-icon {
  font-size: 40px;
}

/* FOOTER */

.footer {
  text-align: center;
  padding: 10px;
  color: #9aa4b5;
  font-size: 11px;
}

/* SCROLLBAR */

.messages::-webkit-scrollbar,
.conversation-list::-webkit-scrollbar {
  width: 5px;
}

.messages::-webkit-scrollbar-thumb,
.conversation-list::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 10px;
}

/* TABLET */

@media (max-width: 900px) {
  .chat-container {
    margin: 16px;
    height: calc(100vh - 120px);
    max-height: none;
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .messages {
    padding: 18px;
  }
}

/* MOBILE */

@media (max-width: 650px) {
  .topbar {
    height: 65px;
    padding: 0 14px;
  }

  .brand-icon {
    width: 36px;
    height: 36px;
    font-size: 18px;
  }

  .brand h1 {
    font-size: 14px;
  }

  .brand p {
    font-size: 9px;
  }

  .back-link {
    font-size: 10px;
  }

  .chat-container {
    display: flex;
    flex-direction: column;

    margin: 10px;
    height: calc(100dvh - 95px);
    min-height: 400px;
  }

  .sidebar {
    flex: 0 0 auto;
    max-height: 175px;

    border-right: 0;
    border-bottom: 1px solid #edf0f4;
  }

  .sidebar-heading {
    padding: 10px 13px;
  }

  .sidebar-heading h2 {
    font-size: 15px;
  }

  .sidebar-heading p {
    font-size: 9px;
  }

  .search-box {
    margin: 0 10px 8px;
    padding: 7px 10px;
  }

  .search-box span {
    font-size: 16px;
  }

  .search-box input {
    font-size: 10px;
  }

  .tabs {
    padding: 0 10px 7px;
  }

  .tabs button {
    padding: 5px 12px;
    font-size: 10px;
  }

  .conversation-list {
    display: none;
  }

  .sidebar-footer {
    display: none;
  }

  .chat-panel {
    flex: 1;
    min-height: 0;
  }

  .chat-header {
    min-height: 62px;
    padding: 0 12px;
  }

  .header-group-icon {
    width: 37px;
    height: 37px;
    font-size: 14px;
  }

  .chat-user h3 {
    font-size: 12px;
  }

  .chat-user p {
    font-size: 10px;
  }

  .messages {
    padding: 15px 10px;
    gap: 13px;
  }

  .message-content {
    max-width: 82%;
  }

  .message-bubble {
    padding: 9px 12px 7px;
  }

  .message-bubble p {
    font-size: 12px;
  }

  .message-form {
    min-height: 65px;
    padding: 9px;
    gap: 7px;
  }

  .attachment-button {
    width: 32px;
    height: 32px;
    font-size: 19px;
  }

  .message-form input {
    height: 39px;
    font-size: 11px;
  }

  .send-button {
    min-width: 39px;
    width: 39px;
    height: 39px;
    padding: 0;
  }

  .send-button span:first-child {
    display: none;
  }
}
</style>
