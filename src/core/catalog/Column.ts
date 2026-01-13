/**
 * Supported data types in our RDBMS
 */
export enum DataType {
  INT = 'INT',
  TEXT = 'TEXT',
  BOOLEAN = 'BOOLEAN'
}

/**
 * Column definition for a table
 */
export class Column {
  constructor(
    public readonly name: string,
    public readonly type: DataType,
    public readonly isPrimaryKey: boolean = false,
    public readonly isUnique: boolean = false,
    public readonly isNullable: boolean = true
  ) {
    // Primary keys are implicitly NOT NULL and UNIQUE
    if (isPrimaryKey) {
      this.isNullable = false;
      this.isUnique = true;
    }
  }

  /**
   * Validates a value against this column's type
   */
  validateValue(value: any): boolean {
    // Check null constraint
    if (value === null || value === undefined) {
      return this.isNullable;
    }

    // Type validation
    switch (this.type) {
      case DataType.INT:
        // Only allow actual numbers or strings that look strictly like integers
        if (typeof value === 'boolean') return false; 
        return Number.isInteger(Number(value));
      
      case DataType.TEXT:
        return typeof value === 'string';
      
      case DataType.BOOLEAN:
        return typeof value === 'boolean';
      
      default:
        return false;
    }
  }

  /**
   * Coerces a value to the correct type
   */
  coerceValue(value: any): any {
    if (value === null || value === undefined) {
      return null;
    }

    switch (this.type) {
      case DataType.INT:
        return parseInt(String(value), 10);
      
      case DataType.TEXT:
        return String(value);
      
      case DataType.BOOLEAN:
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
          return value.toLowerCase() === 'true';
        }
        return Boolean(value);
      
      default:
        return value;
    }
  }

  toString(): string {
    const parts = [this.name, this.type];
    if (this.isPrimaryKey) parts.push('PRIMARY KEY');
    else if (this.isUnique) parts.push('UNIQUE');
    if (!this.isNullable && !this.isPrimaryKey) parts.push('NOT NULL');
    return parts.join(' ');
  }
}