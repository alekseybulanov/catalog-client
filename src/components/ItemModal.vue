<template>
  <VaModal :model-value="true" hide-default-actions @cancel="handleCancel">
    <h3 class="modal-title">{{ formTitle }}</h3>
    <VaForm ref="formRef" class="modal-form">
      <VaInput v-model="editableItem.name" label="Title" :rules="nameRules" />
      <VaTextarea class="form-element" v-model="editableItem.description!" label="Descrption" />
      <VaInput class="form-element-last" v-model="editableItem.imageUrl!" label="URL image" />

      <div v-for="(options, category) in groupedFilters" :key="category">
        <VaSelect
          class="mb-3"
          v-if="!isMultiple(category)"
          v-model="selectedFiltersMap[category]"
          :options="options"
          :label="`${category}`"
          clearable
        />
        <VaSelect
          v-else
          class="mb-3"
          v-model="selectedFiltersMap[category]"
          :options="options"
          :label="`${category}`"
          multiple
          :clearable="isClearable(category)"
        />
      </div>
      <VaFileUpload v-model="file!" dropzone label="Drop your image" />
    </VaForm>
    <div class="modal-actions">
      <VaButton preset="secondary" @click="handleCancel" icon="cancel">Cancel</VaButton>
      <VaButton @click="submit" icon="save">Save</VaButton>
    </div>
  </VaModal>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import type { Item, ItemPayload } from '@/types';
import type { VaForm } from 'vuestic-ui';
import { useCatalogStore } from '@/stores/catalogStore';
import { useModal } from 'vuestic-ui';

const props = defineProps<{
  itemData: Item | null;
}>();

const emit = defineEmits<{
  (e: 'save', payload: ItemPayload): void;
  (e: 'cancel'): void;
}>();

type EditableItem = Partial<Item> & Pick<Item, 'name'>;
const store = useCatalogStore();
const formRef = ref<InstanceType<typeof VaForm> | null>(null);
const editableItem = ref<EditableItem>({ name: '' });
const file = ref<File[]>();

const selectedFiltersMap = ref<Record<string, string | string[]>>({});

const { confirm } = useModal();

const isClearable = computed(() => (category: string) => {
  const selectedValues = selectedFiltersMap.value[category];
  return Array.isArray(selectedValues) && selectedValues.length > 0;
});

const isMultiple = (category: string) => {
  const multipleCategories = ['Стиль', 'Злаки'];
  return multipleCategories.includes(category);
};

const nameRules = computed(() => [
  (value: string) => !!value || 'Field is required',
  (value: string) => {
    const isDuplicate = store.items.some(
      (existingItem) =>
        existingItem.name.toLowerCase() === value.toLowerCase() &&
        existingItem.id !== props.itemData?.id,
    );
    return !isDuplicate || 'Элемент с таким названием уже существует.';
  },
]);

watch(
  () => props.itemData,
  (newItemData) => {
    editableItem.value = newItemData
      ? { ...newItemData }
      : { name: '', description: '', imageUrl: '' };
    file.value = undefined;

    selectedFiltersMap.value = (newItemData?.filters || []).reduce(
      (acc, filterValue) => {
        const filter = store.availableFilters.find((f) => f.value === filterValue);
        if (filter) {
          if (isMultiple(filter.category)) {
            if (!acc[filter.category]) {
              acc[filter.category] = [];
            }
            (acc[filter.category] as string[]).push(filter.value);
          } else {
            acc[filter.category] = filter.value;
          }
        }
        return acc;
      },
      {} as Record<string, string | string[]>,
    );
  },
  { immediate: true },
);

const formTitle = computed(() => (props.itemData ? 'Edit element' : 'New element'));

const groupedFilters = computed(() => {
  const groups: Record<string, string[]> = {};
  store.availableFilters.forEach((filter) => {
    if (!groups[filter.category]) {
      groups[filter.category] = [];
    }
    groups[filter.category]?.push(filter.value);
  });
  return groups;
});

onMounted(() => {
  store.fetchAvailableFilters();
});

const submit = async () => {
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  const fileToSave = file.value?.[0];

  const allSelectedFilters = Object.values(selectedFiltersMap.value)
    .flatMap((value) => (Array.isArray(value) ? value : value || []))
    .filter(Boolean) as string[];

  const payload = {
    item: { ...editableItem.value, filters: allSelectedFilters },
    file: fileToSave,
  };

  emit('save', payload as ItemPayload);
};

const handleCancel = async () => {
  const allSelectedFilters = Object.values(selectedFiltersMap.value)
    .flatMap((value) => (Array.isArray(value) ? value : value || []))
    .filter(Boolean) as string[];

  let hasChanges = false;

  if (props.itemData) {
    const originalFilters = props.itemData.filters || [];
    const areFiltersChanged =
      JSON.stringify([...allSelectedFilters].sort()) !==
      JSON.stringify([...originalFilters].sort());
    const areFormFieldsChanged =
      JSON.stringify(editableItem.value) !== JSON.stringify(props.itemData);
    const isFileChanged = file.value && file.value.length > 0;

    hasChanges = areFormFieldsChanged || isFileChanged || areFiltersChanged;
  } else {
    const isFormFieldsEmpty =
      !editableItem.value.name && !editableItem.value.description && !editableItem.value.imageUrl;
    const isFileEmpty = !file.value || file.value.length === 0;
    const areFiltersEmpty = allSelectedFilters.length === 0;

    hasChanges = !(isFormFieldsEmpty && isFileEmpty && areFiltersEmpty);
  }

  if (hasChanges) {
    const agreed = await confirm({
      title: 'Confirm cancellation',
      message: 'You have unsaved changes. Do you want to close without saving?',
      okText: 'Yes',
      cancelText: 'No',
    });

    if (agreed) {
      emit('cancel');
    }
  } else {
    emit('cancel');
  }
};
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
