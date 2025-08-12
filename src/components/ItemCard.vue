<template>
  <VaCard>
    <VaImage :src="getImageUrl(item.imageUrl)" :ratio="4 / 3" fit="contain" />
    <VaCardTitle>{{ item.name }}</VaCardTitle>
    <VaCardContent>{{ item.description }}</VaCardContent>
    <VaCardActions align="right">
      <VaButton preset="primary" icon="edit" @click="onEdit" />
      <VaButton preset="primary" icon="delete" color="danger" @click="onDelete" />
    </VaCardActions>
  </VaCard>
</template>

<script setup lang="ts">
import type { Item } from '@/types'

const baseUploadsUrl = import.meta.env.VITE_UPLOADS_URL || 'http://localhost:8000/uploads'

function getImageUrl(imageUrl: string) {
  if (!imageUrl) return ''
  if (imageUrl.startsWith('http')) return imageUrl
  return `${baseUploadsUrl}/${imageUrl}`
}

const props = defineProps<{
  item: Item
}>()

const emit = defineEmits<{
  (e: 'edit', item: Item): void
  (e: 'delete', itemId: number): void
}>()

const onEdit = () => emit('edit', props.item)
const onDelete = () => emit('delete', props.item.id)
</script>
