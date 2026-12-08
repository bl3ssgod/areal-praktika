import { createApp } from 'vue';
import { createRouter, createWebHistory } from 'vue-router';
import {
  Notify, Quasar, QBanner, QBtn, QCard, QCardActions, QCardSection, QDialog, QDrawer,
  QForm, QHeader, QIcon, QInput, QItem, QItemSection, QLayout, QList, QPage,
  QPageContainer, QSelect, QSpinner, QTable, QTd, QToolbar, QToolbarTitle, QTooltip,
} from 'quasar';
import ru from 'quasar/lang/ru';
import '@quasar/extras/material-icons/material-icons.css';
import 'quasar/dist/quasar.css';
import './style.css';
import App from './App.vue';
import DirectoryPage from './DirectoryPage.vue';
import { directories } from './directories';

const routes = Object.entries(directories).map(([directory, meta]) => ({
  path: `/${directory}`,
  name: directory,
  component: DirectoryPage,
  props: { directory },
  meta,
}));
routes.push({ path: '/:pathMatch(.*)*', redirect: '/organizations' });

const router = createRouter({ history: createWebHistory(), routes });
router.afterEach((route) => {
  document.title = `${route.meta.title} · Кадровый учёт`;
});

createApp(App)
  .use(Quasar, {
    lang: ru,
    plugins: { Notify },
    components: {
      QBanner, QBtn, QCard, QCardActions, QCardSection, QDialog, QDrawer, QForm,
      QHeader, QIcon, QInput, QItem, QItemSection, QLayout, QList, QPage, QPageContainer,
      QSelect, QSpinner, QTable, QTd, QToolbar, QToolbarTitle, QTooltip,
    },
    config: {
      brand: { primary: '#2b52ce', negative: '#b42337', positive: '#187650' },
      notify: { position: 'bottom-right', timeout: 4200 },
    },
  })
  .use(router)
  .mount('#app');
