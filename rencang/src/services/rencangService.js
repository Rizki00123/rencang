
import { supabase } from '../lib/supabase'

// ==========================================
// 1. FUNGSI DASAR
// ==========================================

function throwIfError(error) {
  if (error) {
    throw new Error(
      error.message || 'Terjadi kesalahan pada Supabase.',
    )
  }
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

// ==========================================
// 2. PEMETAAN DATA
// ==========================================

function mapMember(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.display_name,
    email: row.email,
    role: row.role,
    status: row.status,
    memberNumber: row.member_number,
    joinedAt: row.joined_at,
  }
}

function mapGroup(row, members = []) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    skills: row.skills || [],
    capacity: row.capacity,
    createdBy: row.created_by,
    creatorName: row.creator_name,
    creatorEmail: row.creator_email,
    createdAt: row.created_at,
    createdByMe: false,
    members: members.map(mapMember),
  }
}

function mapApplication(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    groupName:
      row.project_groups?.title ||
      row.groupName ||
      'Kelompok',
    applicantId: row.applicant_id,
    name: row.applicant_name,
    email: row.applicant_email,
    skills: row.skills,
    motivation: row.motivation,
    status: row.status,
    createdAt: row.created_at,
    processedAt: row.processed_at,
  }
}

function mapMessage(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    content: row.content,
    createdAt: row.created_at,
  }
}

// ==========================================
// 3. SESSION DAN USER
// ==========================================

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession()

  throwIfError(error)

  return data.session
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()

  throwIfError(error)

  return data.user
}

// ==========================================
// 4. PROFIL PENGGUNA
// ==========================================

export async function getCurrentProfile() {
  const user = await getCurrentUser()

  if (!user) {
    throw new Error('Silakan login kembali.')
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .eq('id', user.id)
    .maybeSingle()

  throwIfError(error)

  const metadataName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    ''

  return {
    id: user.id,
    name:
      profile?.full_name ||
      metadataName ||
      user.email?.split('@')[0] ||
      'Pengguna RENCANG',
    email: profile?.email || user.email || '',
  }
}

// ==========================================
// 5. UPDATE PROFIL
// ==========================================

export async function updateCurrentProfile(newName) {
  const cleanName = cleanText(newName)

  if (!cleanName) {
    throw new Error('Nama tidak boleh kosong.')
  }

  if (cleanName.length < 3) {
    throw new Error('Nama minimal 3 karakter.')
  }

  if (cleanName.length > 80) {
    throw new Error('Nama maksimal 80 karakter.')
  }

  const user = await getCurrentUser()

  if (!user) {
    throw new Error('Silakan login kembali.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: cleanName,
    })
    .eq('id', user.id)
    .select('id, full_name, email')
    .single()

  throwIfError(error)

  return {
    id: data.id,
    name: data.full_name,
    email: data.email || user.email || '',
  }
}

// ==========================================
// 6. MENGAMBIL ANGGOTA KELOMPOK
// ==========================================

async function attachMembers(groupRows) {
  if (!groupRows.length) return []

  const ids = groupRows.map(group => group.id)

  const { data, error } = await supabase
    .from('group_members')
    .select('*')
    .in('group_id', ids)
    .eq('status', 'approved')
    .order('member_number', { ascending: true })

  throwIfError(error)

  const memberMap = new Map()

  for (const member of data || []) {
    if (!memberMap.has(member.group_id)) {
      memberMap.set(member.group_id, [])
    }

    memberMap.get(member.group_id).push(member)
  }

  return groupRows.map(row =>
    mapGroup(row, memberMap.get(row.id) || []),
  )
}

// ==========================================
// 7. MENGAMBIL KELOMPOK BERDASARKAN ID
// ==========================================

async function getGroupsByIds(ids) {
  if (!ids.length) return []

  const { data, error } = await supabase
    .from('project_groups')
    .select('*')
    .in('id', ids)
    .order('created_at', { ascending: false })

  throwIfError(error)

  return attachMembers(data || [])
}

// ==========================================
// 8. MENGAMBIL SEMUA KELOMPOK
// ==========================================

export async function getGroups() {
  const { data, error } = await supabase
    .from('project_groups')
    .select('*')
    .order('created_at', { ascending: false })

  throwIfError(error)

  const groups = await attachMembers(data || [])
  const profile = await getCurrentProfile()

  return groups.map(group => ({
    ...group,
    createdByMe: group.createdBy === profile.id,
    role:
      group.createdBy === profile.id
        ? 'creator'
        : undefined,
  }))
}

// ==========================================
// 9. MENGAMBIL KELOMPOK SAYA
// ==========================================

export async function getMyGroups() {
  const profile = await getCurrentProfile()

  const { data: owned, error: ownedError } = await supabase
    .from('project_groups')
    .select('id')
    .eq('created_by', profile.id)

  throwIfError(ownedError)

  const { data: memberships, error: memberError } =
    await supabase
      .from('group_members')
      .select('group_id, role')
      .eq('user_id', profile.id)
      .eq('status', 'approved')

  throwIfError(memberError)

  const ids = [
    ...new Set([
      ...(owned || []).map(row => row.id),
      ...(memberships || []).map(row => row.group_id),
    ]),
  ]

  const groups = await getGroupsByIds(ids)

  return groups.map(group => ({
    ...group,
    createdByMe: group.createdBy === profile.id,
    role:
      group.createdBy === profile.id
        ? 'creator'
        : 'member',
  }))
}

// ==========================================
// 10. MENGAMBIL DETAIL KELOMPOK
// ==========================================

export async function getGroupById(groupId) {
  if (!groupId) {
    throw new Error('ID kelompok tidak valid.')
  }

  const { data, error } = await supabase
    .from('project_groups')
    .select('*')
    .eq('id', groupId)
    .maybeSingle()

  throwIfError(error)

  if (!data) return null

  const [group] = await attachMembers([data])
  const profile = await getCurrentProfile()

  return {
    ...group,
    createdByMe: group.createdBy === profile.id,
    role:
      group.createdBy === profile.id
        ? 'creator'
        : undefined,
  }
}

// ==========================================
// 11. MEMBUAT KELOMPOK
// ==========================================

export async function createGroup(payload) {
  const profile = await getCurrentProfile()

  const title = cleanText(payload.title)
  const description = cleanText(payload.description)
  const category = cleanText(payload.category)

  const skills = Array.isArray(payload.skills)
    ? payload.skills.map(cleanText).filter(Boolean)
    : []

  const capacity = Number(payload.capacity)

  if (!title || !description || !category) {
    throw new Error(
      'Nama, kategori, dan deskripsi wajib diisi.',
    )
  }

  if (!skills.length) {
    throw new Error('Minimal satu keahlian harus diisi.')
  }

  if (
    !Number.isInteger(capacity) ||
    capacity < 2 ||
    capacity > 20
  ) {
    throw new Error(
      'Kapasitas harus antara 2 sampai 20 orang.',
    )
  }

  const { data: group, error } = await supabase
    .from('project_groups')
    .insert({
      title,
      category,
      description,
      skills,
      capacity,
      created_by: profile.id,
      creator_name: profile.name,
      creator_email: profile.email,
    })
    .select('*')
    .single()

  throwIfError(error)

  const { data: members, error: memberError } = await supabase
    .from('group_members')
    .select('*')
    .eq('group_id', group.id)
    .eq('user_id', profile.id)
    .eq('status', 'approved')
    .maybeSingle()

  throwIfError(memberError)

  if (!members) {
    console.error(
      'Grup tersimpan, tetapi anggota creator belum ditemukan.',
      group.id,
    )

    throw new Error(
      'Grup berhasil dibuat, tetapi data creator belum ditemukan. ' +
      'Periksa trigger auto_add_group_creator di database.',
    )
  }

  return {
    ...mapGroup(group, [members]),
    createdByMe: true,
    role: 'creator',
  }
}

// ==========================================
// 12. PENGAJUAN BERGABUNG KELOMPOK
// ==========================================

export async function submitApplication(groupId, payload) {
  const profile = await getCurrentProfile()

  const skills = cleanText(payload.skills)
  const motivation = cleanText(payload.motivation)

  if (!skills || !motivation) {
    throw new Error(
      'Keahlian dan alasan bergabung wajib diisi.',
    )
  }

  const { data: group, error: groupError } = await supabase
    .from('project_groups')
    .select('id, created_by, capacity')
    .eq('id', groupId)
    .single()

  throwIfError(groupError)

  if (group.created_by === profile.id) {
    throw new Error('Kamu adalah ketua kelompok ini.')
  }

  const { count, error: countError } = await supabase
    .from('group_members')
    .select('id', { count: 'exact', head: true })
    .eq('group_id', groupId)
    .eq('status', 'approved')

  throwIfError(countError)

  if ((count || 0) >= group.capacity) {
    throw new Error('Kapasitas kelompok sudah penuh.')
  }

  const { data: application, error } = await supabase
    .from('group_applications')
    .insert({
      group_id: groupId,
      applicant_id: profile.id,
      applicant_name: profile.name,
      applicant_email: profile.email,
      skills,
      motivation,
      status: 'pending',
    })
    .select('*')
    .single()

  if (error?.code === '23505') {
    throw new Error('Kamu sudah pernah mengajukan diri.')
  }

  throwIfError(error)

  return mapApplication(application)
}

// ==========================================
// 13. PENGAJUAN MILIK PENGGUNA
// ==========================================

export async function getMyApplications() {
  try {
    const profile = await getCurrentProfile()

    // PEMERIKSAAN IDENTITAS AKUN
    console.log('========== PEMERIKSAAN PENGAJUAN ==========')
    console.log('PROFILE LOGIN:', {
      name: profile.name,
      email: profile.email,
      id: profile.id,
    })

    // MENGAMBIL DATA PENGAJUAN
    const { data, error } = await supabase
      .from('group_applications')
      .select('*, project_groups(title)')
      .eq('applicant_id', profile.id)
      .order('created_at', { ascending: false })

    // PEMERIKSAAN HASIL SUPABASE
    console.log('DATA PENGAJUAN:', data)
    console.log('ERROR PENGAJUAN:', error)

    throwIfError(error)

    const applications = (data || []).map(mapApplication)

    console.log('HASIL PEMETAAN PENGAJUAN:', applications)
    console.log('JUMLAH PENGAJUAN:', applications.length)
    console.log('===========================================')

    return applications
  } catch (error) {
    console.error('GAGAL MENGAMBIL PENGAJUAN:', error)
    throw error
  }
}

// ==========================================
// 14. PENGAJUAN UNTUK KETUA KELOMPOK
// ==========================================

export async function getOwnedApplications() {
  const profile = await getCurrentProfile()

  const { data: groups, error: groupError } = await supabase
    .from('project_groups')
    .select('id, title')
    .eq('created_by', profile.id)

  throwIfError(groupError)

  if (!groups?.length) return []

  const groupIds = groups.map(group => group.id)

  const names = new Map(
    groups.map(group => [group.id, group.title]),
  )

  const { data, error } = await supabase
    .from('group_applications')
    .select('*')
    .in('group_id', groupIds)
    .order('created_at', { ascending: false })

  throwIfError(error)

  return (data || []).map(row =>
    mapApplication({
      ...row,
      groupName: names.get(row.group_id),
    }),
  )
}

// ==========================================
// 15. MEMPROSES PENGAJUAN ANGGOTA
// ==========================================

export async function processApplication(applicationId, status) {
  if (!['approved', 'rejected'].includes(status)) {
    throw new Error('Status pengajuan tidak valid.')
  }

  const { data, error } = await supabase.rpc(
    'process_group_application',
    {
      p_application_id: applicationId,
      p_new_status: status,
    },
  )

  throwIfError(error)

  return mapApplication(data)
}

// ==========================================
// 16. MENGAMBIL PESAN GRUP
// ==========================================

export async function getGroupMessages(groupId) {
  const { data, error } = await supabase
    .from('group_messages')
    .select('*')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true })

  throwIfError(error)

  return (data || []).map(mapMessage)
}

// ==========================================
// 17. MENGIRIM PESAN GRUP
// ==========================================

export async function sendGroupMessage(groupId, content) {
  const profile = await getCurrentProfile()
  const cleanContent = cleanText(content)

  if (!cleanContent) {
    throw new Error('Pesan tidak boleh kosong.')
  }

  const { data, error } = await supabase
    .from('group_messages')
    .insert({
      group_id: groupId,
      sender_id: profile.id,
      sender_name: profile.name,
      sender_email: profile.email,
      content: cleanContent,
    })
    .select('*')
    .single()

  throwIfError(error)

  return mapMessage(data)
}

// ==========================================
// 18. REALTIME PESAN GRUP
// ==========================================

export function subscribeToGroupMessages(groupId, onMessage) {
  const channel = supabase
    .channel(`rencang-group-${groupId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'group_messages',
        filter: `group_id=eq.${groupId}`,
      },
      payload => {
        onMessage(mapMessage(payload.new))
      },
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

// ==========================================
// 19. MENGHAPUS KELOMPOK
// ==========================================

export async function deleteGroup(groupId) {
  const profile = await getCurrentProfile()

  const { data, error } = await supabase
    .from('project_groups')
    .delete()
    .eq('id', groupId)
    .eq('created_by', profile.id)
    .select('id')
    .maybeSingle()

  throwIfError(error)

  if (!data) {
    throw new Error(
      'Kelompok tidak ditemukan atau kamu tidak memiliki izin menghapus kelompok ini.',
    )
  }

  return true
}
