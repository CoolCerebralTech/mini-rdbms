import { Row } from '../storage/Row';

/**
 * Simple hash-based index for fast lookups
 * Maps column values to row references (by array index)
 */
export class HashIndex {
  private index: Map<any, number[]>;

  constructor(
    public readonly tableName: string,
    public readonly columnName: string,
    public readonly isUnique: boolean = false
  ) {
    this.index = new Map();
  }

  /**
   * Build index from existing rows
   */
  build(rows: Row[]): void {
    this.index.clear();

    for (let i = 0; i < rows.length; i++) {
      const value = rows[i][this.columnName];
      this.add(value, i);
    }
  }

  /**
   * Add a value to the index
   */
  add(value: any, rowIndex: number): void {
    if (value === null || value === undefined) {
      return; // Don't index null values
    }

    if (this.isUnique && this.index.has(value)) {
      throw new Error(
        `Duplicate value '${value}' for unique column '${this.columnName}'`
      );
    }

    if (!this.index.has(value)) {
      this.index.set(value, []);
    }

    this.index.get(value)!.push(rowIndex);
  }

  /**
   * Remove a value from the index
   */
  remove(value: any, rowIndex: number): void {
    if (!this.index.has(value)) return;

    const indices = this.index.get(value)!;
    const idx = indices.indexOf(rowIndex);
    
    if (idx !== -1) {
      indices.splice(idx, 1);
    }

    if (indices.length === 0) {
      this.index.delete(value);
    }
  }

  /**
   * Lookup rows by value
   */
  lookup(value: any): number[] {
    return this.index.get(value) || [];
  }

  /**
   * Check if value exists in index
   */
  has(value: any): boolean {
    return this.index.has(value);
  }

  /**
   * Get all indexed values
   */
  getValues(): any[] {
    return Array.from(this.index.keys());
  }

  /**
   * Clear the index
   */
  clear(): void {
    this.index.clear();
  }

  /**
   * Get index size (number of unique values)
   */
  size(): number {
    return this.index.size;
  }
}