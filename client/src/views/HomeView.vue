<template>
  <div>
    <h1 class="va-h1 dashboard-title">Dashboard</h1>
    <div class="dashboard-grid">
      <VaCard>
        <VaCardContent class="statistic-card">
          <VaIcon name="folder" color="primary" size="large" />
          <div>
            <div class="statistic-value">{{ totalCatalogs }}</div>
            <div class="statistic-label">Catalogs:</div>
          </div>
        </VaCardContent>
      </VaCard>

      <VaCard>
        <VaCardContent class="statistic-card">
          <VaIcon name="widgets" color="success" size="large" />
          <div>
            <div class="statistic-value">{{ totalItems }}</div>
            <div class="statistic-label">Elements:</div>
          </div>
        </VaCardContent>
      </VaCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useCatalogStore } from '@/stores/catalogStore';
import { eventBus } from '@/utils/eventBus';

const store = useCatalogStore();

onMounted(() => {
  store.fetchAllCatalogsAndItems();
  eventBus.$on('dataUpdated', () => {
    store.fetchAllCatalogsAndItems();
  });
});

const totalCatalogs = computed(() => store.catalogs.length);
const totalItems = computed(() => store.totalItemsCount);
</script>

<style scoped>
.dashboard-title {
  margin-bottom: 1.5rem;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

@media (min-width: 768px) {
  .dashboard-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.statistic-card {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.statistic-value {
  font-size: 1.125rem;
  font-weight: bold;
}

.statistic-label {
  color: #6b7280;
}
</style>
