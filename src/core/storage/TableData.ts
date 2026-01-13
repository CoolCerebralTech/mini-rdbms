import { Row, RowUtils } from './Row';
import { Table } from '../catalog/Table';

/**
 * Stores actual row data for a table
 * Simple in-memory array storage
 */
export class TableData {
  private rows: Row[];
  private nextRowId: number;

  constructor(public readonly table: Table) {
    this.rows = [];
    this.nextRowId = 1;
  }

  /**
   * Insert a row
   */
  insert(row: Row): Row {
    // 1. Normalize the input row keys to ensure lowercase
    const normalizedRow: Row = {};
    for (const [key, val] of Object.entries(row)) {
      normalizedRow[key.toLowerCase()] = val;
    }

    // 2. CRITICAL FIX: Auto-generate primary key BEFORE validation
    if (this.table.primaryKey) {
      const pkName = this.table.primaryKey.name.toLowerCase();
      
      // If ID is missing, generate it
      if (normalizedRow[pkName] === undefined || normalizedRow[pkName] === null) {
        normalizedRow[pkName] = this.nextRowId++;
      } else {
        // If ID provided, ensure nextRowId stays ahead
        const providedId = Number(normalizedRow[pkName]);
        if (!isNaN(providedId) && providedId >= this.nextRowId) {
          this.nextRowId = providedId + 1;
        }
      }
    }

    // 3. Validate row against schema (Now that ID is present, this will pass)
    const validation = this.table.validateRow(normalizedRow);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // 4. Coerce values to correct types
    const coercedRow: Row = {};
    for (const [colName, column] of this.table.columns) {
      const lowerColName = colName.toLowerCase();
      
      if (normalizedRow[lowerColName] !== undefined) {
        coercedRow[lowerColName] = column.coerceValue(normalizedRow[lowerColName]);
      } else if (column.isNullable) {
        coercedRow[lowerColName] = null;
      }
    }

    // 5. Store the row
    this.rows.push(coercedRow);
    return RowUtils.clone(coercedRow);
  }

  /**
   * Select rows (optionally filtered)
   */
  select(predicate?: (row: Row) => boolean): Row[] {
    let results = this.rows;

    if (predicate) {
      results = results.filter(predicate);
    }

    // Return clones to prevent external modification
    return results.map(row => RowUtils.clone(row));
  }

  /**
   * Update rows matching predicate
   */
  update(updates: Partial<Row>, predicate?: (row: Row) => boolean): number {
    let count = 0;

    // Normalize updates
    const normalizedUpdates: Row = {};
    for (const [key, val] of Object.entries(updates)) {
      normalizedUpdates[key.toLowerCase()] = val;
    }

    for (let i = 0; i < this.rows.length; i++) {
      if (!predicate || predicate(this.rows[i])) {
        // Apply updates
        const updatedRow = { ...this.rows[i], ...normalizedUpdates };

        // Validate updated row
        const validation = this.table.validateRow(updatedRow);
        if (!validation.valid) {
          throw new Error(validation.error);
        }

        // Coerce values
        for (const [colName, column] of this.table.columns) {
          const lowerColName = colName.toLowerCase();
          if (updatedRow[lowerColName] !== undefined) {
            updatedRow[lowerColName] = column.coerceValue(updatedRow[lowerColName]);
          }
        }

        this.rows[i] = updatedRow;
        count++;
      }
    }

    return count;
  }

  /**
   * Delete rows matching predicate
   */
  delete(predicate?: (row: Row) => boolean): number {
    const initialLength = this.rows.length;

    if (predicate) {
      this.rows = this.rows.filter(row => !predicate(row));
    } else {
      this.rows = [];
    }

    return initialLength - this.rows.length;
  }

  /**
   * Get all rows
   */
  getAllRows(): Row[] {
    return this.rows;
  }

  /**
   * Get row count
   */
  count(): number {
    return this.rows.length;
  }

  /**
   * Clear all rows
   */
  clear(): void {
    this.rows = [];
    this.nextRowId = 1;
  }
}