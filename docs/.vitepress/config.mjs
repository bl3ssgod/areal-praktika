import { defineConfig } from 'vitepress';

export default defineConfig({
  lang: 'ru',
  title: 'Кадровый учёт',
  description: 'Документация учебного проекта',
  themeConfig: {
    nav: [
      { text: 'Пользователю', link: '/' },
      { text: 'Администратору', link: '/admin' },
    ],
  },
});
