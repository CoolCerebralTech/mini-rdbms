import { Catalog } from './catalog/Catalog';
import { StorageEngine } from './storage/StorageEngine';
import { IndexManager } from './index/IndexManager';
import { Parser } from './parser/Parser';
import { 
  ASTNodeType,
  CreateTableNode,
  DropTableNode,
  InsertNode,
  SelectNode,
  UpdateNode,
  DeleteNode
} from './parser/AST';
import {
  CreateTableExecutor,
  DropTableExecutor,
  InsertExecutor,
  SelectExecutor,
  UpdateExecutor,
  DeleteExecutor,
  ExecutionResult
} from './executor/Executors';

/**
 * Main Database class
 * Coordinates all subsystems: catalog, storage, indexing, parsing, execution
 */
export class Database {
  private catalog: Catalog;
  private storage: StorageEngine;
  private indexManager: IndexManager;

  constructor(public readonly name: string = 'minidb') {
    this.catalog = new Catalog();
    this.storage = new StorageEngine();
    this.indexManager = new IndexManager();
  }

  /**
   * Execute a SQL statement
   */
  execute(sql: string): ExecutionResult {
    try {
      // Parse SQL
      const parser = new Parser(sql);
      const ast = parser.parse();

      // Execute based on statement type
      switch (ast.type) {
        case ASTNodeType.CREATE_TABLE: {
          const executor = new CreateTableExecutor(
            this.catalog,
            this.storage,
            this.indexManager
          );
          return executor.execute(ast as CreateTableNode);
        }

        case ASTNodeType.DROP_TABLE: {
          const executor = new DropTableExecutor(
            this.catalog,
            this.storage,
            this.indexManager
          );
          return executor.execute(ast as DropTableNode);
        }

        case ASTNodeType.INSERT: {
          const executor = new InsertExecutor(
            this.catalog,
            this.storage,
            this.indexManager
          );
          return executor.execute(ast as InsertNode);
        }

        case ASTNodeType.SELECT: {
          const executor = new SelectExecutor(this.catalog, this.storage);
          return executor.execute(ast as SelectNode);
        }

        case ASTNodeType.UPDATE: {
          const executor = new UpdateExecutor(
            this.catalog,
            this.storage,
            this.indexManager
          );
          return executor.execute(ast as UpdateNode);
        }

        case ASTNodeType.DELETE: {
          const executor = new DeleteExecutor(
            this.catalog,
            this.storage,
            this.indexManager
          );
          return executor.execute(ast as DeleteNode);
        }

        default:
          return {
            success: false,
            error: 'Unsupported statement type'
          };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * List all tables
   */
  listTables(): string[] {
    return this.catalog.listTables();
  }

  /**
   * Describe a table
   */
  describeTable(tableName: string): string {
    try {
      const table = this.catalog.getTable(tableName);
      return table.describe();
    } catch (error: any) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Get row count for a table
   */
  getRowCount(tableName: string): number {
    return this.storage.count(tableName);
  }

  /**
   * Export database to JSON
   */
  export(): string {
    const data: any = {
      name: this.name,
      tables: {}
    };

    for (const tableName of this.catalog.listTables()) {
      const table = this.catalog.getTable(tableName);
      const rows = this.storage.select(tableName);

      data.tables[tableName] = {
        columns: Array.from(table.columns.values()).map(col => ({
          name: col.name,
          type: col.type,
          isPrimaryKey: col.isPrimaryKey,
          isUnique: col.isUnique,
          isNullable: col.isNullable
        })),
        rows
      };
    }

    return JSON.stringify(data, null, 2);
  }

  /**
   * Import database from JSON
   */
  import(jsonData: string): void {
    const data = JSON.parse(jsonData);

    this.catalog.clear();
    this.storage.clear();
    this.indexManager.clear();

    for (const [tableName, tableData] of Object.entries<any>(data.tables)) {
      // Create table
      const createSql = this.buildCreateTableSQL(tableName, tableData.columns);
      this.execute(createSql);

      // Insert rows
      for (const row of tableData.rows) {
        const insertSql = this.buildInsertSQL(tableName, row);
        this.execute(insertSql);
      }
    }
  }

  private buildCreateTableSQL(tableName: string, columns: any[]): string {
    const colDefs = columns
      .map(col => {
        let def = `${col.name} ${col.type}`;
        if (col.isPrimaryKey) def += ' PRIMARY KEY';
        else if (col.isUnique) def += ' UNIQUE';
        if (!col.isNullable && !col.isPrimaryKey) def += ' NOT NULL';
        return def;
      })
      .join(', ');

    return `CREATE TABLE ${tableName} (${colDefs})`;
  }

  private buildInsertSQL(tableName: string, row: any): string {
    const columns = Object.keys(row).join(', ');
    const values = Object.values(row)
      .map(v => {
        if (typeof v === 'string') return `'${v}'`;
        if (v === null) return 'NULL';
        return String(v);
      })
      .join(', ');

    return `INSERT INTO ${tableName} (${columns}) VALUES (${values})`;
  }
}