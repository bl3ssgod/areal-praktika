<script setup>
import { ref } from 'vue';
import { directories } from './directories';

const drawer = ref(false);
</script>

<template>
  <q-layout view="hHh Lpr lFf">
    <q-header class="mobile-bar lt-md">
      <q-toolbar>
        <q-btn flat round dense icon="menu" aria-label="Открыть меню" @click="drawer = !drawer" />
        <q-toolbar-title>Кадровый учёт</q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-drawer v-model="drawer" show-if-above :breakpoint="1023" :width="248" class="sidebar">
      <router-link class="brand" to="/organizations">
        <span class="brand-mark"><q-icon name="badge" size="21px" /></span>
        Кадровый учёт
      </router-link>
      <nav aria-label="Справочники" class="navigation">
        <div class="navigation-label">Справочники</div>
        <q-list>
          <q-item
            v-for="(item, key) in directories"
            :key="key"
            :to="{ name: key }"
            exact
            clickable
            class="nav-item"
            active-class="nav-active"
          >
            <q-item-section avatar><q-icon :name="item.icon" size="20px" /></q-item-section>
            <q-item-section>{{ item.title }}</q-item-section>
          </q-item>
        </q-list>
      </nav>
    </q-drawer>

    <q-page-container>
      <router-view v-slot="{ Component, route }">
        <component :is="Component" :key="route.name" />
      </router-view>
    </q-page-container>
  </q-layout>
</template>
