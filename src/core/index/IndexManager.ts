import { HashIndex } from './HashIndex';
import { Table } from '../catalog/Table';
import { Row } from '../storage/Row';
import { TableData } from '../storage/TableData';

/**
 * Manages all indexes for all tables
 */
export class IndexManager {
  private indexes: Map<string, Map<string, HashIndex>>;

  constructor() {
    this.indexes = new Map();
  }

  /**
   * Create indexes for a table (primary key and unique columns)
   */
  createIndexesForTable(table: Table, tableData: TableData): void {
    const tableName = table.name.toLowerCase();
    
    if (!this.indexes.has(tableName)) {
      this.indexes.set(tableName, new Map());
    }

    const tableIndexes = this.indexes.get(tableName)!;

    // Create index for primary key
    if (table.primaryKey) {
      const pkIndex = new HashIndex(
        table.name,
        table.primaryKey.name,
        true
      );
      pkIndex.build(tableData.getAllRows());
      tableIndexes.set(table.primaryKey.name, pkIndex);
    }

    // Create indexes for unique columns
    for (const colName of table.uniqueColumns) {
      if (colName !== table.primaryKey?.name) {
        const uniqueIndex = new HashIndex(table.name, colName, true);
        uniqueIndex.build(tableData.getAllRows());
        tableIndexes.set(colName, uniqueIndex);
      }
    }
  }

  /**
   * Drop all indexes for a table
   */
  dropIndexesForTable(tableName: string): void {
    const name = tableName.toLowerCase();
    this.indexes.delete(name);
  }

  /**
   * Get index for a column
   */
  getIndex(tableName: string, columnName: string): HashIndex | undefined {
    const name = tableName.toLowerCase();
    return this.indexes.get(name)?.get(columnName);
  }

  /**
   * Rebuild index for a column
   */
  rebuildIndex(
    tableName: string,
    columnName: string,
    tableData: TableData
  ): void {
    const index = this.getIndex(tableName, columnName);
    if (index) {
      index.build(tableData.getAllRows());
    }
  }

  /**
   * Rebuild all indexes for a table
   */
  rebuildAllIndexes(tableName: string, tableData: TableData): void {
    const name = tableName.toLowerCase();
    const tableIndexes = this.indexes.get(name);
    
    if (tableIndexes) {
      for (const index of tableIndexes.values()) {
        index.build(tableData.getAllRows());
      }
    }
  }

  /**
   * Validate uniqueness before insert
   */
  validateUniqueness(tableName: string, row: Row): void {
    const name = tableName.toLowerCase();
    const tableIndexes = this.indexes.get(name);
    
    if (!tableIndexes) return;

    for (const [colName, index] of tableIndexes) {
      const value = row[colName];
      if (value !== null && value !== undefined && index.has(value)) {
        throw new Error(
          `Duplicate value '${value}' for ${
            index.isUnique ? 'unique' : 'primary key'
          } column '${colName}'`
        );
      }
    }
  }

  /**
   * Clear all indexes
   */
  clear(): void {
    this.indexes.clear();
  }
}