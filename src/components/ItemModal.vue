<template>
  <VaModal :model-value="true" hide-default-actions @cancel="$emit('cancel')">
    <h3 class="modal-title">{{ formTitle }}</h3>
    <VaForm ref="formRef" class="modal-form">
      <VaInput
        v-model="editableItem.name"
        label="Title"
        :rules="[(value) => !!value || 'Field is required']"
      />
      <VaTextarea class="form-element" v-model="editableItem.description" label="Descrption" />
      <VaInput class="form-element-last" v-model="editableItem.imageUrl" label="URL image" />

      <div v-for="(options, category) in groupedFilters" :key="category">
        <VaSelect
          class="mb-3"
          v-if="!isMultiple(category)"
          v-model="selectedFiltersMap[category]"
          :options="options"
          :label="`${category} filter`"
          clearable
        />
        <VaSelect
          v-else
          class="mb-3"
          v-model="selectedFiltersMap[category]"
          :options="options"
          :label="`${category} filters`"
          multiple
          clearable
        />
      </div>
      <VaFileUpload v-model="file" dropzone label="Drop your image" />
    </VaForm>
    <div class="modal-actions">
      <VaButton preset="secondary" icon="cancel" @click="$emit('cancel')">Cancel</VaButton>
      <VaButton @click="submit" icon="save">Save</VaButton>
    </div>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import type { Item, ItemPayload } from '@/types'
import type { VaForm } from 'vuestic-ui'
import { useCatalogStore } from '@/stores/catalogStore'

const props = defineProps<{
  itemData: Item | null
}>()

const emit = defineEmits<{
  (e: 'save', payload: ItemPayload): void
  (e: 'cancel'): void
}>()

const store = useCatalogStore()
const formRef = ref<InstanceType<typeof VaForm> | null>(null)
const editableItem = ref<Partial<Item>>({})
const file = ref<File[]>()

const selectedFiltersMap = ref<Record<string, string>>({})

watch(
  () => props.itemData,
  (newItemData) => {
    selectedFiltersMap.value = {}
    editableItem.value = newItemData
      ? { ...newItemData }
      : { name: '', description: '', imageUrl: '' }
    file.value = undefined

    if (newItemData?.filters && newItemData.filters.length > 0) {
      const grouped = newItemData.filters.reduce(
        (acc, filterValue) => {
          const filter = store.availableFilters.find((f) => f.value === filterValue)
          if (filter) {
            acc[filter.category] = filter.value
          }
          return acc
        },
        {} as Record<string, string>,
      )
      selectedFiltersMap.value = grouped
    }
  },
  { immediate: true },
)

const formTitle = computed(() => (props.itemData ? 'Edit element' : 'New element'))

const isMultiple = (category: string) => {
  const multipleCategories = ['Стиль', 'Злаки']
  return multipleCategories.includes(category)
}

const groupedFilters = computed(() => {
  const groups: Record<string, string[]> = {}
  store.availableFilters.forEach((filter) => {
    if (!groups[filter.category]) {
      groups[filter.category] = []
    }
    groups[filter.category].push(filter.value)
  })
  return groups
})

onMounted(() => {
  store.fetchAvailableFilters()
})

const submit = async () => {
  const isValid = await formRef.value?.validate()
  if (isValid) {
    const fileToSave = file.value && file.value.length > 0 ? file.value[0] : undefined

    const allSelectedFilters = Object.values(selectedFiltersMap.value).filter(Boolean) as string[]

    emit('save', {
      item: { ...editableItem.value, filters: allSelectedFilters },
      file: fileToSave,
    })
  }
}
</script>

<style scoped>
.modal-title {
  margin-bottom: 1rem;
  font-size: 1.5rem;
  font-weight: 600;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-element-last {
  margin-bottom: 0.75rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
}
</style>
