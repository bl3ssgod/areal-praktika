<script setup>
import { computed, onMounted, ref } from 'vue';
import { useQuasar } from 'quasar';
import { api } from './api';
import { directories } from './directories';
import DirectoryEditor from './DirectoryEditor.vue';

const props = defineProps({ directory: { type: String, required: true } });
const directory = props.directory;
const config = directories[directory];
const isDepartment = directory === 'departments';
const $q = useQuasar();

const rows = ref([]);
const organizations = ref([]);
const loading = ref(true);
const loadError = ref('');
const search = ref('');
const organizationFilter = ref(null);
const editor = ref(null);
const opening = ref(false);
const pendingDelete = ref(null);
const busy = ref(false);
const saveError = ref('');

const organizationNames = computed(() => new Map(organizations.value.map((org) => [org.id, org.name])));
const departmentNames = computed(() => new Map(rows.value.map((row) => [row.id, row.name])));
const organizationOptions = computed(() => organizations.value.map((org) => ({ label: org.name, value: org.id })));

const columns = [
  { name: 'name', label: 'Наименование', field: 'name', align: 'left', sortable: !isDepartment },
  ...(isDepartment ? [
    { name: 'organization', label: 'Организация', field: (row) => organizationNames.value.get(row.organizationId), align: 'left' },
    { name: 'parent', label: 'Родительский отдел', field: (row) => departmentNames.value.get(row.parentId) ?? '—', align: 'left' },
  ] : []),
  ...(directory !== 'positions' ? [{ name: 'comment', label: 'Комментарий', field: (row) => row.comment ?? '—', align: 'left' }] : []),
  { name: 'actions', label: 'Действия', align: 'right' },
];
const sortByName = (first, second) => first.name.localeCompare(second.name, 'ru') || first.id - second.id;

function orderDepartments(items) {
  const children = new Map();
  for (const row of items) {
    if (!children.has(row.parentId)) children.set(row.parentId, []);
    children.get(row.parentId).push(row);
  }
  for (const siblings of children.values()) siblings.sort(sortByName);
  const stack = [...(children.get(null) ?? [])].reverse().map((row) => ({ ...row, depth: 0 }));
  const ordered = [];
  while (stack.length) {
    const row = stack.pop();
    ordered.push(row);
    for (const child of (children.get(row.id) ?? []).slice().reverse()) {
      stack.push({ ...child, depth: row.depth + 1 });
    }
  }
  return ordered;
}

const visibleRows = computed(() => {
  const scoped = organizationFilter.value === null
    ? rows.value
    : rows.value.filter((row) => row.organizationId === organizationFilter.value);
  const ordered = isDepartment ? orderDepartments(scoped) : [...scoped].sort(sortByName);
  const term = (search.value ?? '').trim().toLocaleLowerCase('ru');
  if (!term) return ordered;
  return ordered.filter((row) => [
    row.name, row.comment, organizationNames.value.get(row.organizationId), departmentNames.value.get(row.parentId),
  ].some((value) => value?.toLocaleLowerCase('ru').includes(term)));
});

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    if (isDepartment) {
      // Сначала список отделов, затем организации, чтобы не потерять только что добавленную связь.
      rows.value = await api.list(directory);
      organizations.value = await api.list('organizations');
    } else {
      rows.value = await api.list(directory);
    }
  } catch (error) {
    loadError.value = error.message;
  } finally {
    loading.value = false;
  }
}

async function edit(id) {
  opening.value = true;
  try {
    editor.value = await api.find(directory, id);
    saveError.value = '';
  } catch (error) {
    $q.notify({ type: 'negative', message: error.message });
  } finally {
    opening.value = false;
  }
}

function create() {
  saveError.value = '';
  editor.value = isDepartment ? { organizationId: organizationFilter.value } : {};
}

async function save(input) {
  if (busy.value) return;
  busy.value = true;
  saveError.value = '';
  try {
    const id = editor.value.id;
    if (id) await api.update(directory, id, input);
    else await api.create(directory, input);
    editor.value = null;
    $q.notify({ type: 'positive', message: id ? 'Изменения сохранены.' : 'Запись добавлена.' });
    await load();
  } catch (error) {
    saveError.value = error.message;
  } finally {
    busy.value = false;
  }
}

async function remove() {
  if (busy.value || !pendingDelete.value) return;
  busy.value = true;
  try {
    await api.remove(directory, pendingDelete.value.id);
    pendingDelete.value = null;
    $q.notify({ type: 'positive', message: 'Запись удалена.' });
    await load();
  } catch (error) {
    pendingDelete.value = null;
    $q.notify({ type: 'negative', message: error.message, timeout: 7000 });
  } finally {
    busy.value = false;
  }
}

onMounted(load);
</script>

<template>
  <q-page class="directory-page">
    <main class="directory-content">
      <header class="page-heading">
        <div>
          <h1>{{ config.title }}</h1>
          <p>{{ config.description }}</p>
        </div>
        <q-btn
          unelevated no-caps color="primary" icon="add" :label="config.add" class="primary-action"
          :disable="loading || opening || !!loadError || (isDepartment && !organizations.length)"
          @click="create"
        />
      </header>

      <q-banner v-if="loadError" rounded class="error-banner load-error" role="alert">
        {{ loadError }}
        <template #action><q-btn flat no-caps label="Повторить" @click="load" /></template>
      </q-banner>
      <q-banner v-else-if="isDepartment && !loading && !organizations.length" rounded class="info-banner">
        Чтобы добавить отдел, сначала создайте организацию.
        <template #action><q-btn flat no-caps color="primary" to="/organizations" label="Открыть организации" /></template>
      </q-banner>

      <section v-if="!loadError" class="table-card" :aria-label="config.title">
        <div class="table-tools">
          <q-input v-model="search" outlined dense clearable placeholder="Поиск по справочнику" aria-label="Поиск по справочнику">
            <template #prepend><q-icon name="search" size="20px" /></template>
          </q-input>
          <q-select
            v-if="isDepartment"
            v-model="organizationFilter"
            :options="organizationOptions"
            outlined dense emit-value map-options clearable
            :display-value="organizationFilter === null ? 'Все организации' : undefined"
            aria-label="Фильтр по организации"
          />
        </div>

        <q-table
          flat
          :rows="visibleRows"
          :columns="columns"
          :loading="loading"
          row-key="id"
          :rows-per-page-options="[10, 25, 50]"
          rows-per-page-label="Строк на странице"
          :pagination-label="(first, last, total) => `${first}–${last} из ${total}`"
        >
          <template #body-cell-name="slot">
            <q-td :props="slot" class="name-cell">
              <span class="row-name" :style="{ marginInlineStart: `${Math.min(slot.row.depth ?? 0, 5) * 14}px` }">
                <q-icon v-if="slot.row.depth" name="subdirectory_arrow_right" size="17px" class="tree-marker" />
                <span>{{ slot.row.name }}</span>
              </span>
            </q-td>
          </template>
          <template #body-cell-comment="slot">
            <q-td :props="slot" class="comment-cell">{{ slot.value }}</q-td>
          </template>
          <template #body-cell-actions="slot">
            <q-td :props="slot" class="actions-cell">
              <q-btn flat round dense icon="edit" :aria-label="`Редактировать ${slot.row.name}`" :disable="opening" @click="edit(slot.row.id)">
                <q-tooltip>Редактировать</q-tooltip>
              </q-btn>
              <q-btn flat round dense icon="delete_outline" class="delete-action" :disable="opening" :aria-label="`Удалить ${slot.row.name}`" @click="pendingDelete = slot.row">
                <q-tooltip>Удалить</q-tooltip>
              </q-btn>
            </q-td>
          </template>
          <template #no-data>
            <div class="empty-state" aria-live="polite">
              <q-spinner v-if="loading" size="28px" color="primary" />
              <template v-else>
                <span class="empty-icon"><q-icon :name="search || organizationFilter !== null ? 'search_off' : config.icon" size="25px" /></span>
                <p>{{ search || organizationFilter !== null ? 'По заданным условиям ничего не найдено' : config.empty }}</p>
                <q-btn
                  v-if="search || organizationFilter !== null"
                  flat no-caps color="primary" label="Сбросить фильтры"
                  @click="search = ''; organizationFilter = null"
                />
              </template>
            </div>
          </template>
        </q-table>
      </section>
    </main>

    <DirectoryEditor
      v-if="editor"
      :directory="directory"
      :record="editor"
      :departments="isDepartment ? rows : []"
      :organizations="organizations"
      :busy="busy"
      :error="saveError"
      @close="editor = null"
      @save="save"
    />

    <q-dialog
      :model-value="!!pendingDelete"
      :persistent="busy"
      aria-labelledby="delete-title"
      @update:model-value="open => { if (!open) pendingDelete = null }"
    >
      <q-card v-if="pendingDelete" class="dialog-card delete-dialog">
        <q-card-section class="dialog-heading">
          <h2 id="delete-title">Удалить запись?</h2>
        </q-card-section>
        <q-card-section class="delete-message">
          Запись «{{ pendingDelete.name }}» исчезнет из справочника.
        </q-card-section>
        <q-card-actions align="right" class="dialog-actions">
          <q-btn flat no-caps label="Отмена" :disable="busy" @click="pendingDelete = null" />
          <q-btn unelevated no-caps color="negative" label="Удалить" :loading="busy" @click="remove" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>
