<template>
  <VaModal :model-value="true" hide-default-actions @cancel="$emit('cancel')">
    <h3 class="modal-title">New Catalog</h3>
    <VaForm ref="formRef" @submit.prevent="submit" class="form">
      <VaInput v-model="name" label="Catalog name" :rules="nameRules" />
    </VaForm>
    <div class="buttons">
      <VaButton preset="secondary" icon="cancel" @click="$emit('cancel')">Cancel</VaButton>
      <VaButton @click="submit" icon="add">Create</VaButton>
    </div>
  </VaModal>
</template>

<script setup lang="ts">
import { useCatalogStore } from '@/stores/catalogStore';
import { computed, ref } from 'vue';
import type { VaForm } from 'vuestic-ui';

const emit = defineEmits<{
  (e: 'save'): void;
  (e: 'cancel'): void;
}>();

const store = useCatalogStore();
const formRef = ref<InstanceType<typeof VaForm> | null>(null);
const name = ref('');

const nameRules = computed(() => [
  (value: string) => !!value || 'Field is required',
  (value: string) => {
    const isDuplicate = store.catalogs.some(
      (catalog) => catalog.name.toLowerCase() === value.toLowerCase(),
    );
    return !isDuplicate || 'Каталог с таким именем уже существует.';
  },
]);

const submit = async () => {
  const isValid = await formRef.value?.validate();
  if (isValid) {
    try {
      await store.addCatalog(name.value);
      emit('save');
    } catch (e) {
      console.error(e);
    }
  }
};
</script>

<style scoped>
.modal-title {
  font-size: 1.5rem;
  margin-bottom: 1rem;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.buttons {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
}
</style>
