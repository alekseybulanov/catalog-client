<template>
  <VaInput
    v-model="searchQuery"
    placeholder="Поиск..."
    clearable
    class="search-input"
    @update:model-value="onSearchChange"
  >
    <template #prependInner>
      <VaIcon name="search" color="secondary" />
    </template>
  </VaInput>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useCatalogStore } from '@/stores/catalogStore';

const store = useCatalogStore();
const searchQuery = ref(store.searchQuery);

const onSearchChange = (newValue: string | null) => {
  store.setSearchQuery(newValue?.toLocaleLowerCase().trim() || '');
};
</script>

<style scoped>
.search-input {
  max-width: 300px;
}
</style>
