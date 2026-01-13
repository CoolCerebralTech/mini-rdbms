import { Column } from './Column';

/**
 * Table schema definition
 * Holds metadata about table structure, columns, and constraints
 */
export class Table {
  public readonly columns: Map<string, Column>;
  public readonly primaryKey?: Column;
  public readonly uniqueColumns: Set<string>;

  constructor(
    public readonly name: string,
    columns: Column[]
  ) {
    this.columns = new Map();
    this.uniqueColumns = new Set();

    for (const column of columns) {
      // FIX: Store all columns with lowercase keys
      const normalizedName = column.name.toLowerCase();
      this.columns.set(normalizedName, column);

      if (column.isPrimaryKey) {
        if (this.primaryKey) {
          throw new Error(`Table ${name} cannot have multiple primary keys`);
        }
        this.primaryKey = column;
        this.uniqueColumns.add(normalizedName);
      } else if (column.isUnique) {
        this.uniqueColumns.add(normalizedName);
      }
    }
  }

  /**
   * Get column by name
   */
  getColumn(name: string): Column | undefined {
    return this.columns.get(name.toLowerCase());
  }

  /**
   * Get all column names
   */
  getColumnNames(): string[] {
    return Array.from(this.columns.keys());
  }

  /**
   * Check if column exists
   */
  hasColumn(name: string): boolean {
    return this.columns.has(name.toLowerCase());
  }

  /**
   * Get column count
   */
  get columnCount(): number {
    return this.columns.size;
  }

  /**
   * Validate a row against this table's schema
   */
  validateRow(row: Record<string, any>): { valid: boolean; error?: string } {
    // Check for required columns
    for (const [colName, column] of this.columns) {
      const value = row[colName];

      // Check if value is missing and column is not nullable
      if ((value === null || value === undefined) && !column.isNullable) {
        return {
          valid: false,
          error: `Column '${colName}' cannot be null`
        };
      }

      // Validate type if value exists
      if (value !== null && value !== undefined) {
        if (!column.validateValue(value)) {
          return {
            valid: false,
            error: `Invalid type for column '${colName}': expected ${column.type}`
          };
        }
      }
    }

    // Check for unknown columns
    for (const key of Object.keys(row)) {
      if (!this.hasColumn(key)) {
        return {
          valid: false,
          error: `Unknown column '${key}' in table '${this.name}'`
        };
      }
    }

    return { valid: true };
  }

  /**
   * Get a description of this table
   */
  describe(): string {
    const lines: string[] = [];
    lines.push(`Table: ${this.name}`);
    lines.push('-'.repeat(50));
    
    for (const column of this.columns.values()) {
      lines.push(`  ${column.toString()}`);
    }
    
    return lines.join('\n');
  }
}