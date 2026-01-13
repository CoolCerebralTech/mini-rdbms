import { Table } from '../catalog/Table';
import { Column, DataType } from '../catalog/Column';
import { Row, RowUtils } from '../storage/Row';
import { StorageEngine } from '../storage/StorageEngine';
import { IndexManager } from '../index/IndexManager';
import { Catalog } from '../catalog/Catalog';
import {
  CreateTableNode,
  DropTableNode,
  InsertNode,
  SelectNode,
  UpdateNode,
  DeleteNode,
  WhereClause,
  Condition,
  ComparisonOperator
} from '../parser/AST';

/**
 * Base executor result
 */
export interface ExecutionResult {
  success: boolean;
  message?: string;
  rows?: Row[];
  rowCount?: number;
  error?: string;
}

/**
 * CREATE TABLE executor
 */
export class CreateTableExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine,
    private indexManager: IndexManager
  ) {}

  execute(node: CreateTableNode): ExecutionResult {
    try {
      // Build columns
      const columns = node.columns.map(
        col =>
          new Column(
            col.name,
            col.dataType,
            col.isPrimaryKey,
            col.isUnique,
            col.isNullable
          )
      );

      // Create table in catalog
      const table = new Table(node.tableName, columns);
      this.catalog.createTable(table);

      // Initialize storage
      this.storage.createTableStorage(table);

      // Create indexes
      const tableData = this.storage.getTableData(node.tableName);
      this.indexManager.createIndexesForTable(table, tableData);

      return {
        success: true,
        message: `Table '${node.tableName}' created successfully`
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

/**
 * DROP TABLE executor
 */
export class DropTableExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine,
    private indexManager: IndexManager
  ) {}

  execute(node: DropTableNode): ExecutionResult {
    try {
      this.catalog.dropTable(node.tableName);
      this.storage.dropTableStorage(node.tableName);
      this.indexManager.dropIndexesForTable(node.tableName);

      return {
        success: true,
        message: `Table '${node.tableName}' dropped successfully`
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

/**
 * INSERT executor
 */
export class InsertExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine,
    private indexManager: IndexManager
  ) {}

  execute(node: InsertNode): ExecutionResult {
    try {
      const table = this.catalog.getTable(node.tableName);

      // Build row object
      const row: Row = {};

      if (node.columns) {
        // Column names specified
        for (let i = 0; i < node.columns.length; i++) {
          const colName = node.columns[i].toLowerCase(); 
          row[colName] = node.values[i];
        }
      } else {
        // No column names, use table order
        const columnNames = table.getColumnNames();
        for (let i = 0; i < node.values.length; i++) {
          row[columnNames[i]] = node.values[i];
        }
      }

      // Validate uniqueness
      this.indexManager.validateUniqueness(node.tableName, row);

      // Insert
      const insertedRow = this.storage.insert(node.tableName, row);

      // Rebuild indexes
      const tableData = this.storage.getTableData(node.tableName);
      this.indexManager.rebuildAllIndexes(node.tableName, tableData);

      return {
        success: true,
        message: '1 row inserted',
        rows: [insertedRow],
        rowCount: 1
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

/**
 * SELECT executor
 */
export class SelectExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine
  ) {}

  execute(node: SelectNode): ExecutionResult {
    try {
      let rows: Row[];

      if (node.join) {
        // Execute join
        const joinExecutor = new JoinExecutor(this.catalog, this.storage);
        rows = joinExecutor.executeJoin(node);
      } else {
        // Simple select
        const predicate = node.where
          ? this.buildPredicate(node.where)
          : undefined;

        rows = this.storage.select(node.tableName, predicate);
      }

      // Project columns
      if (node.columns[0] !== '*') {
        rows = rows.map(row => RowUtils.project(row, node.columns));
      }

      return {
        success: true,
        rows,
        rowCount: rows.length
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  private buildPredicate(where: WhereClause): (row: Row) => boolean {
    return (row: Row) => {
      const results = where.conditions.map(cond =>
        this.evaluateCondition(row, cond)
      );

      if (where.operator === 'AND') {
        return results.every(r => r);
      } else {
        return results.some(r => r);
      }
    };
  }

  private evaluateCondition(row: Row, condition: Condition): boolean {
    const value = row[condition.column.toLowerCase()]; 
    const target = condition.value;

    switch (condition.operator) {
      case ComparisonOperator.EQUAL:
        return value == target;
      case ComparisonOperator.NOT_EQUAL:
        return value != target;
      case ComparisonOperator.LESS_THAN:
        return value < target;
      case ComparisonOperator.GREATER_THAN:
        return value > target;
      case ComparisonOperator.LESS_EQUAL:
        return value <= target;
      case ComparisonOperator.GREATER_EQUAL:
        return value >= target;
      default:
        return false;
    }
  }
}

/**
 * UPDATE executor
 */
export class UpdateExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine,
    private indexManager: IndexManager
  ) {}

  execute(node: UpdateNode): ExecutionResult {
    try {
      const selectExecutor = new SelectExecutor(this.catalog, this.storage);
      const predicate = node.where
        ? selectExecutor['buildPredicate'](node.where)
        : undefined;

      const count = this.storage.update(node.tableName, node.updates, predicate);

      // Rebuild indexes
      const tableData = this.storage.getTableData(node.tableName);
      this.indexManager.rebuildAllIndexes(node.tableName, tableData);

      return {
        success: true,
        message: `${count} row(s) updated`,
        rowCount: count
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

/**
 * DELETE executor
 */
export class DeleteExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine,
    private indexManager: IndexManager
  ) {}

  execute(node: DeleteNode): ExecutionResult {
    try {
      const selectExecutor = new SelectExecutor(this.catalog, this.storage);
      const predicate = node.where
        ? selectExecutor['buildPredicate'](node.where)
        : undefined;

      const count = this.storage.delete(node.tableName, predicate);

      // Rebuild indexes
      const tableData = this.storage.getTableData(node.tableName);
      this.indexManager.rebuildAllIndexes(node.tableName, tableData);

      return {
        success: true,
        message: `${count} row(s) deleted`,
        rowCount: count
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

/**
 * JOIN executor (nested loop join)
 */
export class JoinExecutor {
  constructor(
    private catalog: Catalog,
    private storage: StorageEngine
  ) {}

  executeJoin(node: SelectNode): Row[] {
  if (!node.join) {
    throw new Error('No join clause found');
  }

  const leftTable = node.tableName;
  const rightTable = node.join.tableName;

  const leftRows = this.storage.select(leftTable);
  const rightRows = this.storage.select(rightTable);

  const results: Row[] = [];

  const [cond1Table, cond1Col] = node.join.leftColumn.split('.');
  const [cond2Table, cond2Col] = node.join.rightColumn.split('.');

  let leftColName: string;
  let rightColName: string;

  // Determine which column belongs to the Left Table (main table)
  if (cond1Table.toLowerCase() === leftTable.toLowerCase()) {
    leftColName = cond1Col;
    rightColName = cond2Col; // Assumes the other one is the right table
  } else {
    leftColName = cond2Col;
    rightColName = cond1Col;
  }
  
  // Normalize column names just in case
  leftColName = leftColName.toLowerCase();
  rightColName = rightColName.toLowerCase();

  // Nested loop join
  for (const leftRow of leftRows) {
    for (const rightRow of rightRows) {
      // Compare the correct columns
      if (leftRow[leftColName] === rightRow[rightColName]) {
        const joined = RowUtils.merge(
          leftRow,
          rightRow,
          leftTable,
          rightTable
        );
        results.push(joined);
      }
    }
  }

  return results;
}
}