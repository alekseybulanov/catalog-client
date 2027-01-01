<template>
  <VaCard class="catalog-item-card">
    <div class="image-wrapper">
      <VaImage :src="getImageUrl(item.imageUrl)" class="card-image" />
    </div>
    <div class="card-content-wrapper">
      <VaCardTitle class="card-title">{{ item.name }}</VaCardTitle>
      <VaCardContent>
        <div class="description-text">
          {{ item.description }}
        </div>
        <div class="filters-container mt-2">
          <VaChip
            v-for="(filter, index) in item.filters"
            :key="index"
            size="small"
            class="mr-2 mb-2"
          >
            {{ filter }}
          </VaChip>
        </div>
      </VaCardContent>
    </div>
    <VaCardActions align="right">
      <VaButton preset="primary" icon="edit" @click="onEdit" />
      <VaButton preset="primary" icon="delete" color="danger" @click="onDelete" />
    </VaCardActions>
  </VaCard>
</template>

<script setup lang="ts">
import type { Item } from '@/types';

const baseUploadsUrl = import.meta.env.VITE_UPLOADS_URL || '';
const fallbackImageUrl = '/no-image.png';

function getImageUrl(imageUrl: string) {
  if (!imageUrl) return fallbackImageUrl;
  if (imageUrl.startsWith('http')) return imageUrl;
  return `${baseUploadsUrl}/${imageUrl}`;
}

const props = defineProps<{
  item: Item;
}>();

const emit = defineEmits<{
  (e: 'edit', item: Item): void;
  (e: 'delete', itemId: number): void;
}>();

const onEdit = () => emit('edit', props.item);
const onDelete = () => emit('delete', props.item.id);
</script>

<style scoped>
.catalog-item-card {
  height: 100%;
  margin-top: 1rem;
  border-radius: 8px;
  /* overflow: hidden; */
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -1px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
}

.image-wrapper {
  width: 100%;
  height: 300px;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #e2e8f0;
}

.card-image {
  flex-shrink: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 4px;
}

.card-content-wrapper {
  padding: 1rem;
  flex-grow: 1;
}

.card-title {
  font-weight: bold;
  font-size: 1.25rem;
  line-height: 1.2;
  margin-bottom: 0.5rem;
  display: -webkit-box;
  overflow: hidden;
  text-overflow: ellipsis;
}

.description-text {
  color: #4b5563;
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}

.va-card-actions {
  padding: 0 1rem 1rem;
  margin-top: auto;
}
</style>
