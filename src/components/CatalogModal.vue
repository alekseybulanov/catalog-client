<template>
  <VaModal :model-value="true" hide-default-actions @cancel="$emit('cancel')">
    <h3 class="va-h3 mb-4">New Catalog</h3>
    <VaForm ref="formRef" @submit.prevent="submit">
      <VaInput
        v-model="name"
        label="Catalog name"
        :rules="[(value) => !!value || 'Field is required']"
      />
    </VaForm>
    <div class="flex justify-end gap-2 mt-4">
      <VaButton preset="secondary" icon="cancel" @click="$emit('cancel')">Cancel</VaButton>
      <VaButton @click="submit" icon="add">Create</VaButton>
    </div>
  </VaModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { VaForm } from 'vuestic-ui'

const emit = defineEmits<{
  (e: 'save', name: string): void
  (e: 'cancel'): void
}>()

const formRef = ref<InstanceType<typeof VaForm> | null>(null)
const name = ref('')

const submit = async () => {
  const isValid = await formRef.value?.validate()
  if (isValid) {
    emit('save', name.value)
  }
}
</script>
