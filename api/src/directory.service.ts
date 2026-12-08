import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from './database.service';
import { Directory, directories, parseInput } from './directory.schema';

const missingRecord = () => new NotFoundException('Запись не найдена или удалена.');

@Injectable()
export class DirectoryService {
  constructor(private readonly db: DatabaseService) {}

  async list({ table, fields }: Directory) {
    const result = await this.db.query(
      `SELECT ${fields} FROM ${table} WHERE deleted_at IS NULL ORDER BY name, id`,
    );
    return result.rows;
  }

  async find({ table, fields }: Directory, id: number) {
    const result = await this.db.query(
      `SELECT ${fields} FROM ${table} WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (!result.rows[0]) throw missingRecord();
    return result.rows[0];
  }

  save(directory: Directory, body: unknown, id?: number) {
    const { table, fields } = directory;
    const department = directory.table === 'departments' ? parseInput(directory, body) : null;
    const input = department ?? parseInput(directory, body);

    return this.write(directory, async (client) => {
      const columns = ['name'];
      const values: unknown[] = [input.name];
      if (table !== 'positions') {
        columns.push('comment');
        values.push(input.comment || null);
      }
      if (department) {
        const { organizationId, parentId } = department;
        await this.validateDepartment(client, organizationId, parentId, id);
        columns.push('organization_id', 'parent_id');
        values.push(organizationId, parentId);
      }

      const parameters = columns.map((_, index) => `$${index + 1}`);
      if (id === undefined) {
        const result = await client.query(
          `INSERT INTO ${table} (${columns.join(', ')})
           VALUES (${parameters.join(', ')}) RETURNING ${fields}`,
          values,
        );
        return result.rows[0];
      }

      const assignments = columns.map((column, index) => `${column} = ${parameters[index]}`);
      const result = await client.query(
        `UPDATE ${table} SET ${assignments.join(', ')}, updated_at = now()
         WHERE id = $${values.length + 1} AND deleted_at IS NULL RETURNING ${fields}`,
        [...values, id],
      );
      if (!result.rows[0]) throw missingRecord();
      return result.rows[0];
    });
  }

  remove(directory: Directory, id: number) {
    const { table } = directory;
    return this.write(directory, async (client) => {
      if (table !== 'positions') {
        const relation = table === 'organizations' ? 'organization_id' : 'parent_id';
        const dependents = await client.query(
          `SELECT 1 FROM departments WHERE ${relation} = $1 AND deleted_at IS NULL LIMIT 1`,
          [id],
        );
        if (dependents.rowCount) {
          const message = table === 'organizations'
            ? 'В организации есть действующие отделы. Сначала удалите или перенесите их.'
            : 'У отдела есть действующие подотделы. Сначала удалите или перенесите их.';
          throw new ConflictException(message);
        }
      }

      const result = await client.query(
        `UPDATE ${table} SET deleted_at = now(), updated_at = now()
         WHERE id = $1 AND deleted_at IS NULL`,
        [id],
      );
      if (!result.rowCount) throw missingRecord();
    });
  }

  private write<T>(directory: Directory, operation: (client: PoolClient) => Promise<T>) {
    return this.db.transaction(async (client) => {
      if (directory.table !== directories.positions.table) {
        // Проверка связей и запись выполняются последовательно даже при одновременных запросах.
        // Обычное чтение справочников эта блокировка не останавливает.
        await client.query('LOCK TABLE organizations, departments IN SHARE ROW EXCLUSIVE MODE');
      }
      return operation(client);
    });
  }

  private async validateDepartment(
    client: PoolClient,
    organizationId: number,
    parentId: number | null,
    id?: number,
  ) {
    if (id !== undefined) {
      const current = await client.query<{ organization_id: number }>(
        'SELECT organization_id FROM departments WHERE id = $1 AND deleted_at IS NULL',
        [id],
      );
      if (!current.rows[0]) throw missingRecord();

      if (current.rows[0].organization_id !== organizationId) {
        const children = await client.query(
          'SELECT 1 FROM departments WHERE organization_id = $1 AND parent_id = $2 LIMIT 1',
          [current.rows[0].organization_id, id],
        );
        if (children.rowCount) {
          throw new ConflictException('Нельзя сменить организацию у отдела, к которому привязаны подотделы.');
        }
      }
    }

    const org = await client.query(
      'SELECT 1 FROM organizations WHERE id = $1 AND deleted_at IS NULL',
      [organizationId],
    );
    if (!org.rowCount) throw new BadRequestException('Выбранная организация не найдена или удалена.');
    if (parentId === null) return;

    const ancestors = await client.query<{ id: number }>(
      `WITH RECURSIVE ancestors AS (
         SELECT id, parent_id FROM departments
         WHERE id = $1 AND organization_id = $2 AND deleted_at IS NULL
         UNION
         SELECT d.id, d.parent_id FROM departments d JOIN ancestors a ON d.id = a.parent_id
         WHERE d.organization_id = $2
       )
       SELECT id FROM ancestors`,
      [parentId, organizationId],
    );
    if (!ancestors.rowCount) {
      throw new BadRequestException('Выберите действующий родительский отдел той же организации.');
    }
    if (ancestors.rows.some((ancestor) => ancestor.id === id)) {
      throw new ConflictException('Отдел нельзя вложить в себя или в один из его подотделов.');
    }
  }
}
