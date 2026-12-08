import { BadRequestException, NotFoundException } from '@nestjs/common';
import Joi from 'joi';

const id = Joi.number().integer().min(1).max(2147483647);
const bodyId = id.strict();
const text = Joi.string().trim().pattern(/^[^\x00]*$/).message('Текст содержит недопустимый символ.');
const name = text.min(1).max(255).required()
  .messages({
    'string.empty': 'Введите наименование.',
    'string.max': 'Наименование должно содержать не более 255 символов.',
    'any.required': 'Введите наименование.',
  });
const comment = text.allow('', null).max(4000).default(null)
  .messages({ 'string.max': 'Комментарий должен содержать не более 4000 символов.' });

export const directories = {
  organizations: {
    table: 'organizations',
    fields: 'id, name, comment, created_at AS "createdAt", updated_at AS "updatedAt"',
    schema: Joi.object({ name, comment }).required(),
  },
  departments: {
    table: 'departments',
    fields: 'id, name, comment, organization_id AS "organizationId", parent_id AS "parentId", '
      + 'created_at AS "createdAt", updated_at AS "updatedAt"',
    schema: Joi.object({
      name,
      comment,
      organizationId: bodyId.required().messages({ 'any.required': 'Выберите организацию.' }),
      parentId: bodyId.allow(null).default(null),
    }).required(),
  },
  positions: {
    table: 'positions',
    fields: 'id, name, created_at AS "createdAt", updated_at AS "updatedAt"',
    schema: Joi.object({ name }).required(),
  },
} as const;

export type Directory = (typeof directories)[keyof typeof directories];

export interface DirectoryInput {
  name: string;
  comment?: string | null;
  organizationId?: number;
  parentId?: number | null;
}

type DepartmentInput = DirectoryInput & { organizationId: number; parentId: number | null };

export function parseDirectory(value: string): Directory {
  if (!Object.hasOwn(directories, value)) {
    throw new NotFoundException('Справочник не найден.');
  }
  return directories[value as keyof typeof directories];
}

export function parseId(value: string): number {
  const result = id.validate(value);
  if (!/^\d+$/.test(value) || result.error) {
    throw new BadRequestException('Укажите корректный идентификатор записи.');
  }
  return result.value;
}

export function parseInput(directory: typeof directories.departments, body: unknown): DepartmentInput;
export function parseInput(directory: Directory, body: unknown): DirectoryInput;
export function parseInput(directory: Directory, body: unknown): DirectoryInput {
  const result = directory.schema.validate(body, { abortEarly: false });
  if (result.error) {
    const fields: Record<string, string> = {
      name: 'Укажите наименование строкой.',
      comment: 'Укажите комментарий строкой.',
      organizationId: 'Выберите корректную организацию.',
      parentId: 'Выберите корректный родительский отдел.',
    };
    const messages = result.error.details.map((detail) => {
      if (detail.type === 'object.unknown') return 'В запросе есть неизвестное поле.';
      return detail.message.startsWith('"')
        ? fields[String(detail.path[0])] ?? 'Передайте данные записи в формате JSON.'
        : detail.message;
    });
    throw new BadRequestException([...new Set(messages)].join(' '));
  }
  return result.value;
}
