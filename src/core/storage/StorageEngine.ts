import { TableData } from './TableData';
import { Table } from '../catalog/Table';
import { Row } from './Row';

/**
 * Storage Engine manages all table data
 * Maps table names to their data storage
 */
export class StorageEngine {
  private tableData: Map<string, TableData>;

  constructor() {
    this.tableData = new Map();
  }

  /**
   * Initialize storage for a new table
   */
  createTableStorage(table: Table): void {
    const tableName = table.name.toLowerCase();
    
    if (this.tableData.has(tableName)) {
      throw new Error(`Storage for table '${table.name}' already exists`);
    }

    this.tableData.set(tableName, new TableData(table));
  }

  /**
   * Drop storage for a table
   */
  dropTableStorage(tableName: string): void {
    const name = tableName.toLowerCase();
    
    if (!this.tableData.has(name)) {
      throw new Error(`Storage for table '${tableName}' does not exist`);
    }

    this.tableData.delete(name);
  }

  /**
   * Get table data
   */
  getTableData(tableName: string): TableData {
    const name = tableName.toLowerCase();
    const data = this.tableData.get(name);
    
    if (!data) {
      throw new Error(`Storage for table '${tableName}' does not exist`);
    }

    return data;
  }

  /**
   * Check if table storage exists
   */
  hasTableStorage(tableName: string): boolean {
    return this.tableData.has(tableName.toLowerCase());
  }

  /**
   * Insert a row into a table
   */
  insert(tableName: string, row: Row): Row {
    const data = this.getTableData(tableName);
    return data.insert(row);
  }

  /**
   * Select rows from a table
   */
  select(tableName: string, predicate?: (row: Row) => boolean): Row[] {
    const data = this.getTableData(tableName);
    return data.select(predicate);
  }

  /**
   * Update rows in a table
   */
  update(
    tableName: string,
    updates: Partial<Row>,
    predicate?: (row: Row) => boolean
  ): number {
    const data = this.getTableData(tableName);
    return data.update(updates, predicate);
  }

  /**
   * Delete rows from a table
   */
  delete(tableName: string, predicate?: (row: Row) => boolean): number {
    const data = this.getTableData(tableName);
    return data.delete(predicate);
  }

  /**
   * Get row count for a table
   */
  count(tableName: string): number {
    const data = this.getTableData(tableName);
    return data.count();
  }

  /**
   * Clear all data (for testing)
   */
  clear(): void {
    this.tableData.clear();
  }
}