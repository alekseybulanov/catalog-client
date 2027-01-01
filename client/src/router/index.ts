import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import CatalogView from '@/views/CatalogView.vue';
import HomeView from '@/views/HomeView.vue';

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
  },
  {
    path: '/catalog/:id',
    name: 'catalog',
    component: CatalogView,
    props: (route) => ({ id: Number(route.params.id) }),
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router;
