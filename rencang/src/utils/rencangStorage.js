
const KEYS = {
  createdGroups: 'rencang_created_groups',
  myGroups: 'rencang_my_groups',
  applications: 'rencang_applications',
  messages: 'rencang_group_messages',
}

function readStorage(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function writeStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data))
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

export function isValidGmail(email) {
  return /^[a-z0-9._%+-]+@gmail\.com$/i.test(normalizeEmail(email))
}

// Menyamakan struktur anggota tanpa mengubah identitas dan status mereka.
function normalizeGroup(group) {
  const members = Array.isArray(group.members)
    ? group.members
    : []

  // Ketua hanya dikenali berdasarkan role creator.
  const creator = members.find(
    member => member.role === 'creator'
  )

  const otherMembers = members.filter(
    member => member !== creator
  )

  // Tempatkan ketua di urutan pertama jika datanya tersedia.
  const orderedMembers = creator
    ? [creator, ...otherMembers]
    : otherMembers

  const normalizedMembers = orderedMembers.map((member, index) => ({
    ...member,
    role: member.role === 'creator' ? 'creator' : 'member',
    status: member.status || 'approved',
    memberNumber: index + 1,
  }))

  return {
    ...group,
    members: normalizedMembers,
    capacity: Math.max(1, Number(group.capacity) || 1),
  }
}

export function getGroups() {
  const createdGroups = readStorage(KEYS.createdGroups)
  const myGroups = readStorage(KEYS.myGroups)
  const groupMap = new Map()

  for (const group of myGroups) {
    groupMap.set(
      String(group.id),
      normalizeGroup(group)
    )
  }

  for (const group of createdGroups) {
    const id = String(group.id)
    const previous = groupMap.get(id)

    groupMap.set(
      id,
      normalizeGroup({
        ...previous,
        ...group,
        members: Array.isArray(group.members)
          ? group.members
          : previous?.members || [],
      })
    )
  }

  return [...groupMap.values()]
}

export function saveGroups(groups) {
  const normalizedGroups = groups.map(normalizeGroup)

  writeStorage(KEYS.createdGroups, normalizedGroups)
  writeStorage(KEYS.myGroups, normalizedGroups)
}

export function getGroupById(id) {
  return getGroups().find(
    group => String(group.id) === String(id)
  ) || null
}

// Menghitung hanya anggota yang sudah disetujui.
export function getMemberCount(group) {
  return Array.isArray(group?.members)
    ? group.members.filter(
        member => member.status === 'approved'
      ).length
    : 0
}

// Membuat kelompok sekaligus menetapkan pembuat sebagai ketua nomor 1.
export function createGroup(groupData, creator) {
  const name = String(creator?.name || '').trim()
  const email = normalizeEmail(creator?.email)

  if (!name || !isValidGmail(email)) {
    throw new Error('Nama dan Gmail pembuat kelompok wajib valid.')
  }

  const now = new Date().toISOString()

  const group = normalizeGroup({
    ...groupData,
    id: Date.now(),

    members: [
      {
        name,
        email,
        role: 'creator',
        status: 'approved',
        memberNumber: 1,
        joinedAt: now,
      },
    ],

    createdByMe: true,
    createdAt: now,
  })

  const groups = getGroups()
  groups.unshift(group)
  saveGroups(groups)

  return group
}

export function getApplications() {
  return readStorage(KEYS.applications)
}

export function saveApplications(applications) {
  writeStorage(KEYS.applications, applications)
}

// Mengajukan permintaan bergabung ke kelompok.
export function submitApplication(application) {
  const name = String(application.name || '').trim()
  const email = normalizeEmail(application.email)

  if (!name || !isValidGmail(email)) {
    throw new Error('Masukkan nama dan Gmail yang valid.')
  }

  const group = getGroupById(application.groupId)

  if (!group) {
    throw new Error('Kelompok tidak ditemukan.')
  }

  if (getMemberCount(group) >= group.capacity) {
    throw new Error('Kelompok sudah mencapai kapasitas maksimal.')
  }

  const applications = getApplications()

  const duplicate = applications.some(item =>
    String(item.groupId) === String(application.groupId) &&
    normalizeEmail(item.email) === email &&
    ['pending', 'approved'].includes(item.status)
  )

  if (duplicate) {
    throw new Error(
      'Gmail ini sudah pernah mengajukan atau menjadi anggota kelompok.'
    )
  }

  const newApplication = {
    ...application,
    name,
    email,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }

  applications.unshift(newApplication)
  saveApplications(applications)

  return newApplication
}

// Menyetujui atau menolak pengajuan anggota.
export function updateApplication(application, newStatus) {
  if (!['approved', 'rejected'].includes(newStatus)) {
    throw new Error('Status pengajuan tidak valid.')
  }

  const applications = getApplications()

  const index = applications.findIndex(item =>
    String(item.groupId) === String(application.groupId) &&
    normalizeEmail(item.email) === normalizeEmail(application.email) &&
    item.createdAt === application.createdAt
  )

  if (index === -1) {
    throw new Error('Pengajuan tidak ditemukan.')
  }

  if (applications[index].status !== 'pending') {
    throw new Error('Pengajuan ini sudah diproses.')
  }

  const group = getGroupById(application.groupId)

  if (!group) {
    throw new Error('Kelompok tidak ditemukan.')
  }

  if (newStatus === 'approved') {
    const email = normalizeEmail(application.email)

    const alreadyMember = group.members.some(
      member => normalizeEmail(member.email) === email &&
        member.status === 'approved'
    )

    if (!alreadyMember && getMemberCount(group) >= group.capacity) {
      throw new Error('Kelompok sudah mencapai kapasitas maksimal.')
    }

    if (!alreadyMember) {
      group.members.push({
        name: application.name,
        email,
        role: 'member',
        status: 'approved',
        memberNumber: getMemberCount(group) + 1,
        joinedAt: new Date().toISOString(),
      })
    }

    // Normalisasi nomor anggota tanpa mengubah role ketua.
    const normalizedGroup = normalizeGroup(group)

    const groups = getGroups().map(item =>
      String(item.id) === String(group.id)
        ? normalizedGroup
        : item
    )

    saveGroups(groups)
  }

  applications[index] = {
    ...applications[index],
    status: newStatus,
    processedAt: new Date().toISOString(),
  }

  saveApplications(applications)

  return applications[index]
}

// Mengambil riwayat chat berdasarkan ID kelompok.
export function getGroupMessages(groupId) {
  return readStorage(KEYS.messages).filter(
    message => String(message.groupId) === String(groupId)
  )
}

// Mengirim pesan hanya untuk anggota kelompok yang sudah disetujui.
export function sendGroupMessage(groupId, sender, content) {
  const text = String(content || '').trim()

  if (!text) {
    throw new Error('Pesan tidak boleh kosong.')
  }

  const group = getGroupById(groupId)

  if (!group) {
    throw new Error('Kelompok tidak ditemukan.')
  }

  const email = normalizeEmail(sender?.email)

  const member = group.members.find(
    item =>
      normalizeEmail(item.email) === email &&
      item.status === 'approved'
  )

  if (!member) {
    throw new Error(
      'Hanya anggota yang diterima yang dapat mengirim pesan.'
    )
  }

  const allMessages = readStorage(KEYS.messages)

  const newMessage = {
    id: Date.now(),
    groupId,
    senderName: member.name,
    senderEmail: member.email,
    senderNumber: member.memberNumber,
    content: text,
    createdAt: new Date().toISOString(),
  }

  allMessages.push(newMessage)
  writeStorage(KEYS.messages, allMessages)

  return newMessage
}
