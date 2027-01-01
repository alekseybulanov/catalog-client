import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createVuestic, useColors } from 'vuestic-ui';
import App from './App.vue';
import router from './router';
import 'vuestic-ui/css';
import './assets/main.css';
import { darkTheme, lightTheme } from './utils/themes';

const app = createApp(App);

app.use(createPinia());
app.use(router);


app.use(
  createVuestic({
    config: {
      colors: {
        // currentPresetName: getInitialTheme(),
        presets: {
          light: lightTheme,
          dark: darkTheme,
        },
      },
      components: {
        VaInput: {
          color: 'primary',
        },
        VaTextarea: {
          color: 'primary',
        },
      },
    },
  }),
);

app.mount('#app');

const { applyPreset } = useColors()
const savedTheme = localStorage.getItem('vuestic-theme')
if (savedTheme === 'light' || savedTheme === 'dark') {
  applyPreset(savedTheme)
}
