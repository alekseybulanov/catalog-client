<template>
  <div class="app-layout">
    <VaSidebar>
      <div class="sidebar-actions">
        <VaButton preset="primary" @click="onAddCatalog" icon="add" block>Add Catalog</VaButton>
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
            <VaSidebarItemTitle>{{ catalog.name }}</VaSidebarItemTitle>
          </div>
          <VaButton
            size="medium"
            icon="cancel"
            color="danger"
            preset="plain"
            @click.stop.prevent="onDeleteCatalog(catalog.id)"
            aria-label="Delete Catalog"
          />
        </VaSidebarItemContent>
      </VaSidebarItem>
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
import { onMounted } from 'vue'
import { useCatalogStore } from '@/stores/catalogStore'
import { useRoute, useRouter } from 'vue-router'
import { usePromiseModal } from '@/composables/usePromisifiedModal'
import { useModal } from 'vuestic-ui'
import CatalogModal from '@/components/CatalogModal.vue'
import type { CatalogModalPayload } from './types'

const store = useCatalogStore()
const route = useRoute()
const router = useRouter()
const promiseModal = usePromiseModal()
const { confirm } = useModal()

onMounted(() => {
  store.fetchCatalogs()
})

const onAddCatalog = async () => {
  try {
    const payload = await promiseModal.open<CatalogModalPayload>(CatalogModal)
    if (payload.name && payload.name.trim().length > 0) {
      await store.addCatalog(payload.name.trim())
    }
  } catch (e) {}
}

const onDeleteCatalog = async (id: number) => {
  const agreed = await confirm({
    title: 'Confirm deletion',
    message: 'Are you sure you want to delete the directory and all its items?',
    okText: 'Delete',
    cancelText: 'Cancel',
  })

  if (agreed) {
    await store.deleteCatalog(id)
    if (route.params.id === String(id)) {
      router.push('/')
    }
  }
}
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
</style>
