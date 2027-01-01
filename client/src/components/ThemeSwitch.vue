<template>
  <div class="theme-switch-container">
    <VaButton
      preset="plain"
      @click="toggleTheme"
      :icon="currentPresetName === 'dark' ? 'light_mode' : 'dark_mode'"
      class="icon-button"
    >
    </VaButton>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useColors } from 'vuestic-ui';

const THEME_KEY = 'vuestic-theme';
const { applyPreset, currentPresetName } = useColors();
const theme = ref<'light' | 'dark'>('light');

onMounted(() => {
  const saved = localStorage.getItem(THEME_KEY) as 'light' | 'dark' | null;
  if (saved) {
    theme.value = saved;
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    theme.value = prefersDark ? 'dark' : 'light';
  }
  applyPreset(theme.value);
});

function toggleTheme() {
  theme.value = currentPresetName.value === 'dark' ? 'light' : 'dark';

  applyPreset(theme.value);
  localStorage.setItem(THEME_KEY, theme.value);
}
</script>

<style scoped>
.theme-switch-container {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
