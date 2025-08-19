<template>
  <div>
    <div class="header">
      <h1 class="va-h1">Elements of catalog</h1>
      <VaButton icon="add" @click="openItemModal()" aria-label="Add new item" />
    </div>
    <div class="search-and-filters-container">
      <SearchInput />
      <ItemFilters />
    </div>
    <div class="mt-4 items-grid">
      <ItemCard
        v-for="item in store.items"
        :key="item.id"
        :item="item"
        @edit="openItemModal"
        @delete="handleDelete"
      />
    </div>

    <div v-if="!store.items.length && !store.isLoading" class="empty-message">
      <p>There are no items in this catalog yet.</p>
    </div>

    <div v-if="store.isLoading" class="loading-message">
      <VaProgressCircle indeterminate />
    </div>
  </div>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { useCatalogStore } from '@/stores/catalogStore';
import { usePromiseModal } from '@/composables/usePromisifiedModal';
import { useModal } from 'vuestic-ui';
import type { Item, ItemPayload } from '@/types';
import ItemCard from '@/components/ItemCard.vue';
import ItemModal from '@/components/ItemModal.vue';
import SearchInput from '@/components/SearchInput.vue';
import ItemFilters from '@/components/ItemFilters.vue';

const props = defineProps<{ id: number }>();

const store = useCatalogStore();
const { open } = usePromiseModal();
const { confirm } = useModal();

const openItemModal = async (item: Item | null = null) => {
  try {
    const payload = await open<ItemPayload>(ItemModal, { itemData: item });
    if (payload) {
      await store.saveItem(payload);
    }
  } catch (e) {}
};

const handleDelete = async (itemId: number) => {
  const agreed = await confirm({
    title: 'Confirm deletion',
    message: 'Are you sure you want to delete the item?',
    okText: 'Delete',
    cancelText: 'Cancel',
    blur: true,
  });

  if (agreed) {
    await store.deleteItem(itemId);
  }
};

watch(
  () => props.id,
  (newId) => {
    if (newId) {
      store.fetchItems(newId);
    }
  },
  { immediate: true },
);
</script>

<style scoped>
.search-and-filters-container {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.items-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

@media (min-width: 640px) {
  .items-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 768px) {
  .items-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (min-width: 1024px) {
  .items-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

.empty-message,
.loading-message {
  text-align: center;
}
</style>
