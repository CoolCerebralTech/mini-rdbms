import { DataType } from '../catalog/Column';

/**
 * Base AST node
 */
export enum ASTNodeType {
  CREATE_TABLE = 'CREATE_TABLE',
  DROP_TABLE = 'DROP_TABLE',
  INSERT = 'INSERT',
  SELECT = 'SELECT',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE'
}

export interface ASTNode {
  type: ASTNodeType;
}

/**
 * Column definition in CREATE TABLE
 */
export interface ColumnDefinition {
  name: string;
  dataType: DataType;
  isPrimaryKey: boolean;
  isUnique: boolean;
  isNullable: boolean;
}

/**
 * CREATE TABLE statement
 */
export interface CreateTableNode extends ASTNode {
  type: ASTNodeType.CREATE_TABLE;
  tableName: string;
  columns: ColumnDefinition[];
}

/**
 * DROP TABLE statement
 */
export interface DropTableNode extends ASTNode {
  type: ASTNodeType.DROP_TABLE;
  tableName: string;
}

/**
 * INSERT statement
 */
export interface InsertNode extends ASTNode {
  type: ASTNodeType.INSERT;
  tableName: string;
  columns?: string[];
  values: any[];
}

/**
 * WHERE clause condition
 */
export enum ComparisonOperator {
  EQUAL = '=',
  NOT_EQUAL = '!=',
  LESS_THAN = '<',
  GREATER_THAN = '>',
  LESS_EQUAL = '<=',
  GREATER_EQUAL = '>='
}

export interface Condition {
  column: string;
  operator: ComparisonOperator;
  value: any;
}

export interface WhereClause {
  conditions: Condition[];
  operator: 'AND' | 'OR';
}

/**
 * JOIN clause
 */
export interface JoinClause {
  tableName: string;
  leftColumn: string;
  rightColumn: string;
}

/**
 * SELECT statement
 */
export interface SelectNode extends ASTNode {
  type: ASTNodeType.SELECT;
  columns: string[];
  tableName: string;
  where?: WhereClause;
  join?: JoinClause;
}

/**
 * UPDATE statement
 */
export interface UpdateNode extends ASTNode {
  type: ASTNodeType.UPDATE;
  tableName: string;
  updates: Record<string, any>;
  where?: WhereClause;
}

/**
 * DELETE statement
 */
export interface DeleteNode extends ASTNode {
  type: ASTNodeType.DELETE;
  tableName: string;
  where?: WhereClause;
}