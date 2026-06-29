import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { public: true }
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/RegisterView.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    component: () => import('@/components/layout/AppShell.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('@/views/HomeView.vue'),
      },
      {
        path: 'garage',
        name: 'garage',
        component: () => import('@/views/GarageView.vue'),
      },
      {
        path: 'garage/add',
        name: 'garage-add',
        component: () => import('@/views/AddMotorcycleView.vue'),
      },
      {
        path: 'garage/:id',
        name: 'motorcycle-detail',
        component: () => import('@/views/MotorcycleDetailView.vue'),
      },
      {
        path: 'garage/:id/timeline',
        name: 'timeline',
        component: () => import('@/views/TimelineView.vue'),
      },
      {
        path: 'garage/:id/service/add',
        name: 'service-add',
        component: () => import('@/views/AddServiceView.vue'),
      },
      {
        path: 'garage/:id/fuel/add',
        name: 'fuel-add',
        component: () => import('@/views/AddFuelView.vue'),
      },
      {
        path: 'garage/:id/expense/add',
        name: 'expense-add',
        component: () => import('@/views/AddExpenseView.vue'),
      },
      {
        path: 'expense',
        name: 'expense',
        component: () => import('@/views/ExpenseView.vue'),
      },
    ]
  }
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.isAuthenticated) {
    return { name: 'login' }
  }
  if (to.meta.public && auth.isAuthenticated) {
    return { name: 'home' }
  }
})
