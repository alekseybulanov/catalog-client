<template>
  <div class="app-layout">
    <VaSidebar
      :hoverable="!isMobile"
      :minimized="isMinimized"
      minimized-width="64px"
      @mouseenter="onMouseEnter"
      @mouseleave="onMouseLeave"
    >
      <div class="sidebar-header">
        <div v-if="!isMinimized" class="logo-full">
          <router-link to="/">
            <img src="/large_catalog.png" height="104px" alt="App Logo" />
          </router-link>
        </div>
        <div v-else class="logo-collapsed">
          <img src="/catalog.png" width="64px" height="64px" alt="App Logo" />
        </div>
      </div>

      <div class="sidebar-actions">
        <div class="button-wrapper">
          <VaButton
            v-if="!isMinimized"
            preset="primary"
            @click="onAddCatalog"
            icon="add"
            :block="!isMinimized"
            class="animated-button"
          >
            Добавить каталог
          </VaButton>

          <VaButton
            v-else
            preset="primary"
            @click="onAddCatalog"
            icon="add"
            class="animated-button"
          />
        </div>
      </div>

      <VaSidebarItem
        v-for="catalog in store.catalogs"
        :key="catalog.id"
        :to="`/catalog/${catalog.id}`"
        :active="route.params.id === String(catalog.id)"
      >
        <VaSidebarItemContent class="sidebar-item-content">
          <div class="sidebar-item-title-wrapper">
            <VaIcon name="folder" />
            <VaSidebarItemTitle v-if="!isMinimized">
              {{ catalog.name }}
            </VaSidebarItemTitle>
          </div>
          <VaButton
            v-if="!isMinimized"
            size="medium"
            icon="cancel"
            icon-color="danger"
            preset="plain"
            @click.stop.prevent="onDeleteCatalog(catalog.id)"
            aria-label="Delete Catalog"
          />
        </VaSidebarItemContent>
      </VaSidebarItem>

      <div class="sidebar-footer">
        <VaButton
          preset="plain"
          icon="settings"
          @click="onSettingsClick"
          aria-label="Settings"
          :size="!isMinimized ? 'large' : 'small'"
        />
        <ThemeSwitch class="mt-3" />
      </div>
    </VaSidebar>

    <main class="content">
      <router-view />
    </main>

    <component
      v-if="promiseModal.component.value"
      :is="promiseModal.component.value"
      v-bind="promiseModal.componentProps.value"
      @save="promiseModal.confirm"
      @cancel="promiseModal.cancel"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useCatalogStore } from '@/stores/catalogStore';
import { useRoute, useRouter } from 'vue-router';
import { usePromiseModal } from '@/composables/usePromisifiedModal';
import { useModal } from 'vuestic-ui';
import CatalogModal from '@/components/CatalogModal.vue';
import { useWindowSize } from '@vueuse/core';
import ThemeSwitch from './components/ThemeSwitch.vue';

const { width } = useWindowSize();
const store = useCatalogStore();
const route = useRoute();
const router = useRouter();
const promiseModal = usePromiseModal();
const { confirm } = useModal();

const isMobile = ref(false);
const isMinimized = ref(false);

onMounted(() => {
  store.fetchCatalogs();
});

const onAddCatalog = async () => {
  try {
    const name = await promiseModal.open<string>(CatalogModal);
    if (name && name.trim().length > 0) {
      await store.addCatalog(name.trim());
    }
  } catch (e) {}
};

const onDeleteCatalog = async (id: number) => {
  const agreed = await confirm({
    title: 'Подтверждение удаления',
    message: 'Вы уверены, что хотите удалить этот каталог и все его элементы?',
    okText: 'Удалить',
    cancelText: 'Отмена',
  });

  if (agreed) {
    await store.deleteCatalog(id);
    if (route.params.id === String(id)) {
      router.push('/');
    }
  }
};

const onSettingsClick = () => {};

const onMouseEnter = () => {
  if (!isMobile.value) {
    isMinimized.value = false;
  }
};
const onMouseLeave = () => {
  if (!isMobile.value) {
    isMinimized.value = true;
  }
};

watch(
  width,
  (newWidth) => {
    const breakpoint = 768;
    isMobile.value = newWidth < breakpoint;
    if (isMobile.value) {
      isMinimized.value = false;
    } else {
      isMinimized.value = true;
    }
  },
  { immediate: true },
);
</script>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
}
.content {
  padding: 2rem;
  width: 100%;
  overflow-y: auto;
}
.sidebar-header {
  text-align: center;
}
.sidebar-actions {
  padding: 1rem;
}
.sidebar-item-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}
.sidebar-item-title-wrapper {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.sidebar-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: auto;
  padding: 1rem;
  text-align: center;
}

.animated-button {
  transition:
    transform 0.2s ease-in-out,
    box-shadow 0.2s ease-in-out;
}

.animated-button:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
}
</style>
