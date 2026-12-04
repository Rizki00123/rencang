
<script setup>
import { computed, ref } from 'vue'

const activeTab = ref('Semua')
const search = ref('')
const activeId = ref(1)
const newMessage = ref('')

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
      { id: 1, sender: 'them', author: 'Budi', text: 'Desain halaman sudah saya kirim.', time: '18.30' },
      { id: 2, sender: 'me', text: 'Baik, nanti saya periksa.', time: '18.35' }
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

const activeConversation = computed(() =>
  conversations.value.find(item => item.id === activeId.value)
)

const filteredConversations = computed(() => {
  return conversations.value.filter(item => {
    const matchesTab =
      activeTab.value === 'Semua' ||
      (activeTab.value === 'Personal' && item.type === 'Personal') ||
      (activeTab.value === 'Grup' && item.type === 'Grup')

    return matchesTab &&
      item.name.toLowerCase().includes(search.value.toLowerCase())
  })
})

function sendMessage() {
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

  activeConversation.value.preview = text
  newMessage.value = ''
}
</script>

<template>
  <div class="chat-page">
    <header class="topbar">
      <div class="brand">
        <div class="brand-icon">R</div>
        <div>
          <h1>RENCANG</h1>
          <p>Temukan Teman, Wujudkan Karya</p>
        </div>
      </div>

      <a class="back-link" href="/">← Kembali ke Beranda</a>
    </header>

    <main class="chat-container">
      <aside class="sidebar">
        <div class="sidebar-heading">
          <h2>Pesan</h2>
          <span class="message-count">{{ conversations.length }}</span>
        </div>

        <div class="search-box">
          <span>⌕</span>
          <input v-model="search" placeholder="Cari percakapan..." />
        </div>

        <div class="tabs">
          <button
            v-for="tab in ['Semua', 'Personal', 'Grup']"
            :key="tab"
            :class="{ selected: activeTab === tab }"
            @click="activeTab = tab"
          >
            {{ tab }}
          </button>
        </div>

        <div class="conversation-list">
          <button
            v-for="item in filteredConversations"
            :key="item.id"
            class="conversation"
            :class="{ active: activeId === item.id }"
            @click="activeId = item.id"
          >
            <div class="avatar">
              {{ item.avatar }}
              <span v-if="item.online" class="online-dot"></span>
            </div>

            <div class="conversation-info">
              <div class="conversation-title">
                <strong>{{ item.name }}</strong>
                <span>{{ item.type === 'Grup' ? 'Grup' : '' }}</span>
              </div>
              <p>{{ item.preview }}</p>
            </div>
          </button>

          <p v-if="filteredConversations.length === 0" class="empty">
            Percakapan tidak ditemukan.
          </p>
        </div>
      </aside>

      <section v-if="activeConversation" class="chat-panel">
        <div class="chat-header">
          <div class="avatar">
            {{ activeConversation.avatar }}
            <span v-if="activeConversation.online" class="online-dot"></span>
          </div>

          <div class="chat-user">
            <h3>{{ activeConversation.name }}</h3>
            <p v-if="activeConversation.type === 'Grup'">
              Grup · {{ activeConversation.members }} anggota
            </p>
            <p v-else :class="{ online: activeConversation.online }">
              {{ activeConversation.online ? 'Online' : 'Offline' }}
            </p>
          </div>

          <button class="more-button" title="Informasi percakapan">•••</button>
        </div>

        <div class="messages">
          <div class="date-label">Riwayat pesan</div>

          <div
            v-for="message in activeConversation.messages"
            :key="message.id"
            class="message-row"
            :class="message.sender === 'me' ? 'mine' : 'theirs'"
          >
            <div class="message-bubble">
              <strong v-if="message.author" class="message-author">
                {{ message.author }}
              </strong>
              <p>{{ message.text }}</p>
              <span>{{ message.time }}</span>
            </div>
          </div>

          <div class="typing-indicator">
            <span></span><span></span><span></span>
            <small>Indikator mengetik akan muncul di sini</small>
          </div>
        </div>

        <form class="message-form" @submit.prevent="sendMessage">
          <input
            v-model="newMessage"
            placeholder="Tulis pesan..."
            autocomplete="off"
          />
          <button type="submit" :disabled="!newMessage.trim()">
            Kirim ↑
          </button>
        </form>
      </section>

      <section v-else class="chat-panel empty-panel">
        <div class="empty-icon">✉</div>
        <h3>Percakapan tidak ditemukan</h3>
        <p>Pilih percakapan lain untuk mulai membaca pesan.</p>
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
  background: #f5f7fb;
  color: #172033;
  font-family: Inter, Arial, sans-serif;
}

.topbar {
  height: 76px;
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
  color: #53627b;
  text-decoration: none;
  font-size: 13px;
}

.chat-container {
  max-width: 1150px;
  height: 690px;
  max-height: calc(100vh - 125px);
  min-height: 450px;
  margin: 28px auto;
  display: grid;
  grid-template-columns: 340px 1fr;
  background: white;
  border: 1px solid #e7eaf0;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 30px #1e293b0a;
}

.sidebar {
  border-right: 1px solid #edf0f4;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sidebar-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 23px 20px 15px;
}

.sidebar-heading h2 {
  margin: 0;
  font-size: 20px;
}

.message-count {
  background: #eaf1ff;
  color: #2563eb;
  padding: 3px 8px;
  border-radius: 20px;
  font-size: 11px;
}

.search-box {
  margin: 0 16px 15px;
  padding: 10px 12px;
  display: flex;
  gap: 9px;
  align-items: center;
  border: 1px solid #e7eaf0;
  border-radius: 9px;
  color: #8490a5;
}

.search-box input,
.message-form input {
  border: 0;
  outline: 0;
  width: 100%;
  background: transparent;
  font-size: 13px;
}

.tabs {
  display: flex;
  padding: 0 16px 12px;
  gap: 7px;
}

.tabs button {
  border: 0;
  background: #f4f6fa;
  color: #68758a;
  border-radius: 7px;
  padding: 8px 12px;
  font-size: 11px;
  cursor: pointer;
}

.tabs button.selected {
  background: #eaf1ff;
  color: #2563eb;
  font-weight: 700;
}

.conversation-list {
  overflow-y: auto;
}

.conversation {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  border: 0;
  background: white;
  padding: 15px 17px;
  text-align: left;
  cursor: pointer;
}

.conversation:hover,
.conversation.active {
  background: #f1f5ff;
}

.avatar {
  flex-shrink: 0;
  position: relative;
  width: 43px;
  height: 43px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #e7edff;
  color: #315ac4;
  font-weight: 700;
}

.online-dot {
  position: absolute;
  width: 11px;
  height: 11px;
  right: 0;
  bottom: 0;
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

.chat-panel {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.chat-header {
  height: 76px;
  padding: 0 23px;
  border-bottom: 1px solid #edf0f4;
  display: flex;
  align-items: center;
  gap: 12px;
}

.chat-user {
  flex: 1;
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

.chat-user p.online {
  color: #16a34a;
}

.more-button {
  background: transparent;
  border: 0;
  color: #718096;
  cursor: pointer;
}

.messages {
  flex: 1;
  padding: 22px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.date-label {
  align-self: center;
  color: #9aa4b5;
  font-size: 10px;
  margin-bottom: 8px;
}

.message-row {
  display: flex;
}

.message-row.mine {
  justify-content: flex-end;
}

.message-bubble {
  max-width: 75%;
  padding: 11px 14px 7px;
  border-radius: 12px;
  background: #f0f2f6;
}

.mine .message-bubble {
  background: #2563eb;
  color: white;
  border-bottom-right-radius: 3px;
}

.theirs .message-bubble {
  border-bottom-left-radius: 3px;
}

.message-bubble p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.message-bubble span {
  display: block;
  text-align: right;
  font-size: 9px;
  opacity: 0.7;
  margin-top: 5px;
}

.message-author {
  display: block;
  font-size: 10px;
  margin-bottom: 5px;
  color: #2563eb;
}

.typing-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #9aa4b5;
  font-size: 10px;
  margin-top: auto;
}

.typing-indicator span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #aab5c5;
}

.message-form {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #edf0f4;
}

.message-form input {
  border: 1px solid #e7eaf0;
  border-radius: 9px;
  padding: 13px;
}

.message-form button {
  border: 0;
  border-radius: 9px;
  background: #2563eb;
  color: white;
  padding: 12px 17px;
  font-size: 12px;
  cursor: pointer;
}

.message-form button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty {
  text-align: center;
  padding: 20px;
  color: #8994a7;
  font-size: 12px;
}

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

.footer {
  text-align: center;
  padding: 10px;
  color: #9aa4b5;
  font-size: 11px;
}

@media (max-width: 700px) {
  .topbar {
    padding: 0 16px;
  }

  .back-link {
    font-size: 11px;
  }

  .chat-container {
    margin: 12px;
    height: calc(100vh - 115px);
    max-height: none;
    min-height: 400px;
    grid-template-columns: 105px 1fr;
  }

  .sidebar-heading {
    padding: 18px 8px 12px;
  }

  .sidebar-heading h2 {
    font-size: 14px;
  }

  .message-count,
  .search-box span,
  .conversation-info p,
  .conversation-title span {
    display: none;
  }

  .search-box {
    margin: 0 7px 10px;
    padding: 8px 5px;
  }

  .search-box input {
    font-size: 10px;
  }

  .tabs {
    padding: 0 5px 8px;
    flex-direction: column;
    gap: 4px;
  }

  .tabs button {
    padding: 7px 3px;
    font-size: 10px;
  }

  .conversation {
    padding: 12px 8px;
    flex-direction: column;
    gap: 5px;
    text-align: center;
  }

  .conversation-title {
    justify-content: center;
  }

  .conversation-title strong {
    font-size: 9px;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .chat-header {
    padding: 0 10px;
    gap: 8px;
  }

  .chat-header .avatar {
    width: 35px;
    height: 35px;
  }

  .chat-user h3 {
    font-size: 11px;
  }

  .messages {
    padding: 12px 8px;
  }

  .message-bubble {
    max-width: 90%;
  }

  .message-bubble p {
    font-size: 11px;
  }

  .message-form {
    padding: 10px 8px;
    gap: 6px;
  }

  .message-form button {
    padding: 11px 9px;
  }
}
</style>
