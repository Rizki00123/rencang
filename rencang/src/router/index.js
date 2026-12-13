
import { createRouter, createWebHistory } from 'vue-router'
import { getCurrentSession } from '../services/auth'

// ==========================================
// ROUTER CONFIGURATION
// ==========================================

const router = createRouter({
  history: createWebHistory(),

  routes: [
    // ==========================================
    // PUBLIC ROUTES
    // ==========================================

    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
      meta: { guestOnly: true },
    },

    // ==========================================
    // PRIVATE ROUTES
    // ==========================================

    {
      path: '/home',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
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

    // ==========================================
    // NOT FOUND
    // ==========================================

    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
})

// ==========================================
// NAVIGATION GUARD
// ==========================================

router.beforeEach(async (to) => {
  const requiresAuth = to.matched.some(
    (record) => record.meta.requiresAuth
  )

  const guestOnly = to.matched.some(
    (record) => record.meta.guestOnly
  )

  // Periksa session hanya jika diperlukan
  if (!requiresAuth && !guestOnly) {
    return true
  }

  let session = null

  try {
    session = await getCurrentSession()
  } catch (error) {
    console.error('Gagal memeriksa session:', error)

    // Jangan izinkan akses ke halaman privat
    if (requiresAuth) {
      return { name: 'login' }
    }

    return true
  }

  const isLoggedIn = Boolean(session)

  // Pengguna belum login
  if (requiresAuth && !isLoggedIn) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  // Pengguna sudah login tidak perlu membuka login/register
  if (guestOnly && isLoggedIn) {
    return { name: 'home' }
  }

  return true
})

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router
