<template>
  <VaModal :model-value="true" hide-default-actions @cancel="$emit('cancel')">
    <h3 class="va-h3 mb-4">{{ formTitle }}</h3>
    <VaForm ref="formRef" class="flex flex-col gap-4">
      <VaInput
        v-model="editableItem.name"
        label="Title"
        :rules="[(value) => !!value || 'Field is required']"
      />
      <VaTextarea v-model="editableItem.description" label="Descrption" />
      <VaInput v-model="editableItem.imageUrl" label="URL image" />
      <VaFileUpload v-model="file" dropzone label="Drop your image" />
    </VaForm>
    <div class="flex justify-end gap-2 mt-4">
      <VaButton preset="secondary" icon="cancel" @click="$emit('cancel')">Cancel</VaButton>
      <VaButton @click="submit" icon="save">Save</VaButton>
    </div>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, computed, watchEffect } from 'vue'
import type { Item, ItemPayload } from '@/types'
import type { VaForm } from 'vuestic-ui'

const props = defineProps<{
  itemData: Item | null
}>()

const emit = defineEmits<{
  (e: 'save', payload: ItemPayload): void
  (e: 'cancel'): void
}>()

const formRef = ref<InstanceType<typeof VaForm> | null>(null)
const editableItem = ref<Partial<Item>>({})
const file = ref<File[]>()

watchEffect(() => {
  editableItem.value = props.itemData
    ? { ...props.itemData }
    : { name: '', description: '', imageUrl: '' }
  file.value = undefined
})

const formTitle = computed(() => (props.itemData ? 'Редактировать элемент' : 'Новый элемент'))

const submit = async () => {
  const isValid = await formRef.value?.validate()
  if (isValid) {
    const fileToSave = file.value && file.value.length > 0 ? file.value[0] : undefined

    emit('save', {
      item: editableItem.value,
      file: fileToSave,
    })
  }
}
</script>
