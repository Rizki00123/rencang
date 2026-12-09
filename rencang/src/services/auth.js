
import { supabase } from '../lib/supabase'

const normalizeEmail = (email) => email.trim().toLowerCase()

const isValidGmail = (email) => {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email)
}

export async function registerUser({ fullName, email, password }) {
  const cleanName = fullName.trim()
  const cleanEmail = normalizeEmail(email)

  if (!cleanName) {
    throw new Error('Nama lengkap wajib diisi.')
  }

  if (!isValidGmail(cleanEmail)) {
    throw new Error('Gunakan alamat Gmail dengan akhiran @gmail.com.')
  }

  if (password.length < 8) {
    throw new Error('Password minimal 8 karakter.')
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        full_name: cleanName,
      },
    },
  })

  if (error) throw error

  return data
}

export async function loginUser({ email, password }) {
  const cleanEmail = normalizeEmail(email)

  if (!isValidGmail(cleanEmail)) {
    throw new Error('Gunakan alamat Gmail dengan akhiran @gmail.com.')
  }

  if (!password) {
    throw new Error('Password wajib diisi.')
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  })

  if (error) throw error

  return data
}

export async function logoutUser() {
  const { error } = await supabase.auth.signOut()

  if (error) throw error
}

export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  return data.session
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  return data.user
}
