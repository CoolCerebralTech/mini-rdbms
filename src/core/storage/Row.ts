/**
 * Represents a single row in a table
 * Simple map of column name to value
 */
export type Row = Record<string, any>;

/**
 * Row utilities
 */
export class RowUtils {
  /**
   * Clone a row
   */
  static clone(row: Row): Row {
    return { ...row };
  }

  /**
   * Compare two rows for equality
   */
  static equals(row1: Row, row2: Row): boolean {
    const keys1 = Object.keys(row1).sort();
    const keys2 = Object.keys(row2).sort();

    if (keys1.length !== keys2.length) return false;

    for (let i = 0; i < keys1.length; i++) {
      if (keys1[i] !== keys2[i]) return false;
      if (row1[keys1[i]] !== row2[keys2[i]]) return false;
    }

    return true;
  }

  /**
   * Project specific columns from a row
   */
  static project(row: Row, columnNames: string[]): Row {
    const result: Row = {};
    for (const col of columnNames) {
      const normalizedCol = col.toLowerCase();
      
      // Check if the normalized key exists
      if (normalizedCol in row) {
        result[col] = row[normalizedCol]; // Return using the requested casing (optional) or stored casing
      } else {
        // Handle "table.column" format for joins
        // If row has "users.name" and col is "name"
        // This part is tricky in simple engines, but for now let's stick to direct access
      }
    }
    return result;
  }

  /**
   * Merge two rows (for joins)
   */
  static merge(row1: Row, row2: Row, prefix1?: string, prefix2?: string): Row {
    const result: Row = {};

    for (const [key, value] of Object.entries(row1)) {
      const newKey = prefix1 ? `${prefix1}.${key}` : key;
      result[newKey] = value;
    }

    for (const [key, value] of Object.entries(row2)) {
      const newKey = prefix2 ? `${prefix2}.${key}` : key;
      result[newKey] = value;
    }

    return result;
  }

  /**
   * Create a null row (for outer joins)
   */
  static createNullRow(columnNames: string[]): Row {
    const result: Row = {};
    for (const col of columnNames) {
      result[col] = null;
    }
    return result;
  }
}