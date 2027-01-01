<template>
  <div class="filters-container">
    <div v-for="(options, category) in groupedFilters" :key="category" class="filter-group">
      <!-- <h4>{{ category }}</h4> -->

      <VaSelect
        v-if="!isMultiple(category)"
        v-model="selectedFilters[category]"
        :options="options"
        :label="`${category}`"
        clearable
        class="filter-select"
        @update:model-value="onFilterChange"
      />

      <VaSelect
        v-else
        v-model="selectedFilters[category]"
        :options="options"
        :label="`${category}`"
        multiple
        class="filter-select"
        @update:model-value="onFilterChange"
        :clearable="isClearable(category)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useCatalogStore } from '@/stores/catalogStore';
import type { Filter } from '@/types';

const store = useCatalogStore();

const selectedFilters = ref<Record<string, string | string[]>>({});

const isClearable = computed(() => (category: string) => {
  const selectedValues = selectedFilters.value[category];
  return Array.isArray(selectedValues) && selectedValues.length > 0;
});

const groupedFilters = computed(() => {
  const groups: Record<string, string[]> = {};
  store.availableFilters.forEach((filter: Filter) => {
    if (!groups[filter.category]) {
      groups[filter.category] = [];
    }
    groups[filter.category]?.push(filter.value);
  });
  return groups;
});

const isMultiple = (category: string) => {
  const multipleCategories = ['Стиль', 'Злаки'];
  return multipleCategories.includes(category);
};

onMounted(() => {
  store.fetchAvailableFilters();
});

const onFilterChange = () => {
  const allSelectedFilters = Object.values(selectedFilters.value)
    .flatMap((value) => (Array.isArray(value) ? value : value || []))
    .filter(Boolean) as string[];
  store.setFilters(allSelectedFilters);
};
</script>

<style scoped>
.filters-container {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  min-width: 200px;
}

.filter-select {
  width: 100%;
}
</style>
