<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  directory: { type: String, required: true },
  record: { type: Object, required: true },
  organizations: { type: Array, required: true },
  departments: { type: Array, required: true },
  busy: Boolean,
  error: { type: String, default: '' },
});
defineEmits(['save', 'close']);

const form = ref({
  name: props.record.name ?? '',
  comment: props.record.comment ?? '',
  organizationId: props.record.organizationId ?? null,
  parentId: props.record.parentId ?? null,
});
const isDepartment = props.directory === 'departments';

const organizations = computed(() => props.organizations.map(({ id, name }) => ({ label: name, value: id })));
const parentOptions = computed(() => {
  const byId = new Map(props.departments.map((row) => [row.id, row]));
  return props.departments
    .filter((row) => {
      if (row.organizationId !== form.value.organizationId) return false;
      for (let ancestor = row; ancestor; ancestor = byId.get(ancestor.parentId)) {
        if (ancestor.id === props.record.id) return false;
      }
      return true;
    })
    .map(({ id, name }) => ({ label: name, value: id }));
});

const title = props.record.id
  ? { organizations: 'Редактировать организацию', departments: 'Редактировать отдел', positions: 'Редактировать должность' }[props.directory]
  : { organizations: 'Новая организация', departments: 'Новый отдел', positions: 'Новая должность' }[props.directory];

function payload() {
  const { name, comment, organizationId, parentId } = form.value;
  if (isDepartment) return { name, comment, organizationId, parentId };
  if (props.directory === 'organizations') return { name, comment };
  return { name };
}
</script>

<template>
  <q-dialog :model-value="true" :persistent="busy" aria-labelledby="editor-title" @hide="$emit('close')">
    <q-card class="dialog-card">
      <q-form @submit="$emit('save', payload())">
        <q-card-section class="dialog-heading">
          <h2 id="editor-title">{{ title }}</h2>
          <q-btn flat round icon="close" aria-label="Закрыть" :disable="busy" @click="$emit('close')" />
        </q-card-section>
        <q-card-section class="dialog-body">
          <q-banner v-if="error" dense rounded class="error-banner" role="alert">{{ error }}</q-banner>
          <q-input
            v-model="form.name"
            outlined
            autofocus
            label="Наименование"
            :disable="busy"
            :rules="[value => !!value.trim() || 'Введите наименование', value => value.trim().length <= 255 || 'Максимум 255 символов']"
            hide-bottom-space
          />
          <template v-if="isDepartment">
            <q-select
              v-model="form.organizationId"
              :options="organizations"
              outlined
              emit-value
              map-options
              label="Организация"
              :disable="busy"
              :rules="[value => value !== null || 'Выберите организацию']"
              hide-bottom-space
              @update:model-value="form.parentId = null"
            />
            <q-select
              v-model="form.parentId"
              :options="parentOptions"
              outlined
              emit-value
              map-options
              clearable
              label="Родительский отдел"
              :disable="busy || form.organizationId === null"
              :display-value="form.parentId === null ? 'Без родительского отдела' : undefined"
            >
              <template #no-option><q-item><q-item-section>Нет доступных отделов</q-item-section></q-item></template>
            </q-select>
          </template>
          <q-input
            v-if="directory !== 'positions'"
            v-model="form.comment"
            type="textarea"
            rows="3"
            outlined
            label="Комментарий"
            :disable="busy"
            :rules="[value => value.trim().length <= 4000 || 'Максимум 4000 символов']"
            hide-bottom-space
          />
        </q-card-section>
        <q-card-actions align="right" class="dialog-actions">
          <q-btn flat no-caps label="Отмена" :disable="busy" @click="$emit('close')" />
          <q-btn unelevated no-caps color="primary" label="Сохранить" type="submit" :loading="busy" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>
