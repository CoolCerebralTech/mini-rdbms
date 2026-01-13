import { Table } from './Table';

/**
 * Catalog manages all table schemas in the database
 * This is the "schema registry" of our RDBMS
 */
export class Catalog {
  private tables: Map<string, Table>;

  constructor() {
    this.tables = new Map();
  }

  /**
   * Create a new table
   */
  createTable(table: Table): void {
    const tableName = table.name.toLowerCase();
    
    if (this.tables.has(tableName)) {
      throw new Error(`Table '${table.name}' already exists`);
    }

    this.tables.set(tableName, table);
  }

  /**
   * Drop a table
   */
  dropTable(tableName: string): void {
    const name = tableName.toLowerCase();
    
    if (!this.tables.has(name)) {
      throw new Error(`Table '${tableName}' does not exist`);
    }

    this.tables.delete(name);
  }

  /**
   * Get a table by name
   */
  getTable(tableName: string): Table {
    const name = tableName.toLowerCase();
    const table = this.tables.get(name);
    
    if (!table) {
      throw new Error(`Table '${tableName}' does not exist`);
    }

    return table;
  }

  /**
   * Check if table exists
   */
  hasTable(tableName: string): boolean {
    return this.tables.has(tableName.toLowerCase());
  }

  /**
   * List all table names
   */
  listTables(): string[] {
    return Array.from(this.tables.keys());
  }

  /**
   * Get all tables
   */
  getAllTables(): Table[] {
    return Array.from(this.tables.values());
  }

  /**
   * Clear all tables (for testing)
   */
  clear(): void {
    this.tables.clear();
  }
}