
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/my-groups',
      name: 'my-groups',
      component: () => import('../views/MyGroupsView.vue'),
    },
    {
      path: '/groups/:id/chat',
      name: 'group-chat',
      component: () => import('../views/GroupChatView.vue'),
    },
    {
      path: '/manage-applications',
      name: 'manage-applications',
      component: () => import('../views/ManageApplicationsView.vue'),
    },
  ],
})

export default router
