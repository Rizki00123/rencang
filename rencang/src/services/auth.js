
import { supabase } from '../lib/supabase'

// ==========================================
// HELPER / VALIDATION
// ==========================================

// Normalisasi email
const normalizeEmail = (email) => {
  if (typeof email !== 'string') {
    throw new Error('Email wajib diisi.')
  }

  return email.trim().toLowerCase()
}

// Validasi format Gmail
const isValidGmail = (email) => {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email)
}

// Validasi nama lengkap
const validateName = (fullName) => {
  if (typeof fullName !== 'string' || !fullName.trim()) {
    throw new Error('Nama lengkap wajib diisi.')
  }

  return fullName.trim()
}

// Validasi password
const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    throw new Error('Password minimal 8 karakter.')
  }

  return password
}

// Validasi email Gmail
const validateEmail = (email) => {
  const cleanEmail = normalizeEmail(email)

  if (!isValidGmail(cleanEmail)) {
    throw new Error('Gunakan alamat Gmail dengan akhiran @gmail.com.')
  }

  return cleanEmail
}

// ==========================================
// REGISTER USER
// ==========================================

export async function registerUser({ fullName, email, password }) {
  const cleanName = validateName(fullName)
  const cleanEmail = validateEmail(email)
  const cleanPassword = validatePassword(password)

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: cleanPassword,
    options: {
      data: {
        full_name: cleanName,
      },
    },
  })

  if (error) throw error

  return data
}

// ==========================================
// LOGIN USER
// ==========================================

export async function loginUser({ email, password }) {
  const cleanEmail = validateEmail(email)

  if (typeof password !== 'string' || !password) {
    throw new Error('Password wajib diisi.')
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  })

  if (error) throw error

  return data
}

// ==========================================
// LOGOUT USER
// ==========================================

export async function logoutUser() {
  const { error } = await supabase.auth.signOut()

  if (error) throw error

  return true
}

// ==========================================
// GET CURRENT SESSION
// ==========================================

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  return data.session
}

// ==========================================
// GET CURRENT USER
// ==========================================

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  return data.user
}

// ==========================================
// GET CURRENT PROFILE
// ==========================================

export async function getMyProfile() {
  const user = await getCurrentUser()

  if (!user) {
    throw new Error('Silakan login terlebih dahulu.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, created_at')
    .eq('id', user.id)
    .single()

  if (error) throw error

  return data
}

// ==========================================
// UPDATE PROFILE
// ==========================================

export async function updateMyProfile({ fullName }) {
  const cleanName = validateName(fullName)

  const user = await getCurrentUser()

  if (!user) {
    throw new Error('Silakan login terlebih dahulu.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: cleanName,
    })
    .eq('id', user.id)
    .select('id, full_name, email, created_at')
    .single()

  if (error) throw error

  return data
}

// ==========================================
// AUTH STATE CHANGE LISTENER
// ==========================================

export function onAuthStateChange(callback) {
  const { data } = supabase.auth.onAuthStateChange(
    (event, session) => {
      callback(event, session)
    }
  )

  return data.subscription
}

// ==========================================
// CHECK AUTHENTICATION
// ==========================================

export async function isAuthenticated() {
  const session = await getCurrentSession()

  return !!session
}
