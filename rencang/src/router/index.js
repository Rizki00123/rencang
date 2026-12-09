
import { createRouter, createWebHistory } from 'vue-router'
import { getCurrentSession } from '../services/auth'

const router = createRouter({
  history: createWebHistory(),

  routes: [
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/home',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/my-groups',
      name: 'my-groups',
      component: () => import('../views/MyGroupsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/groups/:id/chat',
      name: 'group-chat',
      component: () => import('../views/GroupChatView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/manage-applications',
      name: 'manage-applications',
      component: () => import('../views/ManageApplicationsView.vue'),
      meta: { requiresAuth: true },
    },
  ],
})

// Memeriksa status login sebelum membuka halaman
router.beforeEach(async (to) => {
  let session = null

  try {
    session = await getCurrentSession()
  } catch (error) {
    console.error('Gagal memeriksa session:', error)
  }

  const isLoggedIn = Boolean(session)

  // Halaman yang hanya bisa dibuka setelah login
  if (to.meta.requiresAuth && !isLoggedIn) {
    return { name: 'login' }
  }

  // Pengguna yang sudah login tidak perlu kembali ke login/register
  if (
    isLoggedIn &&
    (to.name === 'login' || to.name === 'register')
  ) {
    return { name: 'home' }
  }

  return true
})

export default router
