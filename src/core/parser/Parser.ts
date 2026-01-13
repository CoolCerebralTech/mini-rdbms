import { Tokenizer, Token, TokenType } from './Tokenizer';
import {
  ASTNode,
  ASTNodeType,
  CreateTableNode,
  DropTableNode,
  InsertNode,
  SelectNode,
  UpdateNode,
  DeleteNode,
  ColumnDefinition,
  WhereClause,
  Condition,
  ComparisonOperator,
  JoinClause
} from './AST';
import { DataType } from '../catalog/Column';

export class Parser {
  private tokens: Token[];
  private current: number;

  constructor(input: string) {
    const tokenizer = new Tokenizer(input);
    this.tokens = tokenizer.tokenize();
    this.current = 0;
  }

  parse(): ASTNode {
    const token = this.peek();
    if (token.type === TokenType.EOF) {
      throw new Error("Unexpected end of input");
    }

    switch (token.type) {
      case TokenType.CREATE: return this.parseCreateTable();
      case TokenType.DROP: return this.parseDropTable();
      case TokenType.INSERT: return this.parseInsert();
      case TokenType.SELECT: return this.parseSelect();
      case TokenType.UPDATE: return this.parseUpdate();
      case TokenType.DELETE: return this.parseDelete();
      default:
        throw new Error(`Unexpected token: ${token.value}`);
    }
  }

  // --- HELPER TO NORMALIZE IDENTIFIERS ---
  private consumeIdentifier(): string {
    const value = this.consume(TokenType.IDENTIFIER).value;
    return value.toLowerCase(); // <--- THIS FIXES EVERYTHING
  }

  private parseCreateTable(): CreateTableNode {
    this.consume(TokenType.CREATE);
    this.consume(TokenType.TABLE);
    
    // Use the helper
    const tableName = this.consumeIdentifier();
    
    this.consume(TokenType.LEFT_PAREN);
    const columns = this.parseColumnDefinitions();
    this.consume(TokenType.RIGHT_PAREN);
    
    this.consumeOptional(TokenType.SEMICOLON);

    return { type: ASTNodeType.CREATE_TABLE, tableName, columns };
  }

  private parseColumnDefinitions(): ColumnDefinition[] {
    const columns: ColumnDefinition[] = [];

    do {
      // Use the helper
      const name = this.consumeIdentifier();
      const dataType = this.parseDataType();
      
      let isPrimaryKey = false;
      let isUnique = false;
      let isNullable = true;

      while (true) {
        const token = this.peek();
        if (token.type === TokenType.PRIMARY) {
          this.consume(TokenType.PRIMARY);
          this.consume(TokenType.KEY);
          isPrimaryKey = true;
          isUnique = true;
          isNullable = false;
        } else if (token.type === TokenType.UNIQUE) {
          this.consume(TokenType.UNIQUE);
          isUnique = true;
        } else if (token.type === TokenType.NOT) {
          this.consume(TokenType.NOT);
          this.consume(TokenType.NULL);
          isNullable = false;
        } else {
          break;
        }
      }

      columns.push({ name, dataType, isPrimaryKey, isUnique, isNullable });
    } while (this.consumeOptional(TokenType.COMMA));

    return columns;
  }

  private parseDataType(): DataType {
    const token = this.advance();
    switch (token.type) {
      case TokenType.INT: return DataType.INT;
      case TokenType.TEXT: return DataType.TEXT;
      case TokenType.BOOLEAN: return DataType.BOOLEAN;
      default: throw new Error(`Invalid data type: ${token.value}`);
    }
  }

  private parseDropTable(): DropTableNode {
    this.consume(TokenType.DROP);
    this.consume(TokenType.TABLE);
    const tableName = this.consumeIdentifier();
    this.consumeOptional(TokenType.SEMICOLON);
    return { type: ASTNodeType.DROP_TABLE, tableName };
  }

  private parseInsert(): InsertNode {
    this.consume(TokenType.INSERT);
    this.consume(TokenType.INTO);
    const tableName = this.consumeIdentifier();
    
    let columns: string[] | undefined;
    
    if (this.peek().type === TokenType.LEFT_PAREN) {
      this.consume(TokenType.LEFT_PAREN);
      columns = [];
      do {
        columns.push(this.consumeIdentifier());
      } while (this.consumeOptional(TokenType.COMMA));
      this.consume(TokenType.RIGHT_PAREN);
    }
    
    this.consume(TokenType.VALUES);
    this.consume(TokenType.LEFT_PAREN);
    const values = this.parseValueList();
    this.consume(TokenType.RIGHT_PAREN);
    this.consumeOptional(TokenType.SEMICOLON);

    return { type: ASTNodeType.INSERT, tableName, columns, values };
  }

  private parseSelect(): SelectNode {
    this.consume(TokenType.SELECT);
    const columns = this.parseSelectColumns();
    this.consume(TokenType.FROM);
    const tableName = this.consumeIdentifier();
    
    let join: JoinClause | undefined;
    if (this.peek().type === TokenType.JOIN) {
      join = this.parseJoin();
    }
    
    let where: WhereClause | undefined;
    if (this.peek().type === TokenType.WHERE) {
      where = this.parseWhere();
    }
    
    this.consumeOptional(TokenType.SEMICOLON);
    return { type: ASTNodeType.SELECT, columns, tableName, join, where };
  }

  private parseSelectColumns(): string[] {
    if (this.peek().type === TokenType.STAR) {
      this.consume(TokenType.STAR);
      return ['*'];
    }

    const columns: string[] = [];
    do {
      let colName = this.consumeIdentifier();
      if (this.consumeOptional(TokenType.DOT)) {
        const col = this.consumeIdentifier();
        colName = `${colName}.${col}`;
      }
      columns.push(colName);
    } while (this.consumeOptional(TokenType.COMMA));

    return columns;
  }

  private parseJoin(): JoinClause {
    this.consume(TokenType.JOIN);
    const tableName = this.consumeIdentifier();
    
    this.consume(TokenType.ON);
    const leftTable = this.consumeIdentifier();
    this.consume(TokenType.DOT);
    const leftColumn = this.consumeIdentifier();
    
    this.consume(TokenType.EQUAL);
    
    const rightTable = this.consumeIdentifier();
    this.consume(TokenType.DOT);
    const rightColumn = this.consumeIdentifier();

    return {
      tableName,
      leftColumn: `${leftTable}.${leftColumn}`,
      rightColumn: `${rightTable}.${rightColumn}`
    };
  }

  private parseWhere(): WhereClause {
    this.consume(TokenType.WHERE);
    const conditions: Condition[] = [];
    let operator: 'AND' | 'OR' = 'AND';

    do {
      const column = this.consumeIdentifier();
      const op = this.parseComparisonOperator();
      const value = this.parseValue();
      
      conditions.push({ column, operator: op, value });
      
      if (this.peek().type === TokenType.AND) {
        this.consume(TokenType.AND);
        operator = 'AND';
      } else if (this.peek().type === TokenType.OR) {
        this.consume(TokenType.OR);
        operator = 'OR';
      } else {
        break;
      }
    } while (true);

    return { conditions, operator };
  }

  private parseComparisonOperator(): ComparisonOperator {
    const token = this.advance();
    switch (token.type) {
      case TokenType.EQUAL: return ComparisonOperator.EQUAL;
      case TokenType.NOT_EQUAL: return ComparisonOperator.NOT_EQUAL;
      case TokenType.LESS_THAN: return ComparisonOperator.LESS_THAN;
      case TokenType.GREATER_THAN: return ComparisonOperator.GREATER_THAN;
      case TokenType.LESS_EQUAL: return ComparisonOperator.LESS_EQUAL;
      case TokenType.GREATER_EQUAL: return ComparisonOperator.GREATER_EQUAL;
      default: throw new Error(`Invalid comparison operator: ${token.value}`);
    }
  }

  private parseUpdate(): UpdateNode {
    this.consume(TokenType.UPDATE);
    const tableName = this.consumeIdentifier();
    this.consume(TokenType.SET);
    
    const updates: Record<string, any> = {};
    do {
      const column = this.consumeIdentifier();
      this.consume(TokenType.EQUAL);
      updates[column] = this.parseValue();
    } while (this.consumeOptional(TokenType.COMMA));
    
    let where: WhereClause | undefined;
    if (this.peek().type === TokenType.WHERE) {
      where = this.parseWhere();
    }
    this.consumeOptional(TokenType.SEMICOLON);
    return { type: ASTNodeType.UPDATE, tableName, updates, where };
  }

  private parseDelete(): DeleteNode {
    this.consume(TokenType.DELETE);
    this.consume(TokenType.FROM);
    const tableName = this.consumeIdentifier();
    
    let where: WhereClause | undefined;
    if (this.peek().type === TokenType.WHERE) {
      where = this.parseWhere();
    }
    this.consumeOptional(TokenType.SEMICOLON);
    return { type: ASTNodeType.DELETE, tableName, where };
  }

  private parseValueList(): any[] {
    const values: any[] = [];
    do {
      values.push(this.parseValue());
    } while (this.consumeOptional(TokenType.COMMA));
    return values;
  }

  private parseValue(): any {
    const token = this.advance();
    switch (token.type) {
      case TokenType.NUMBER: return parseInt(token.value, 10);
      case TokenType.STRING: return token.value; // Strings keep their case!
      case TokenType.TRUE: return true;
      case TokenType.FALSE: return false;
      case TokenType.NULL: return null;
      default: throw new Error(`Unexpected value token: ${token.value}`);
    }
  }

  private peek(): Token {
    return this.tokens[this.current];
  }

  private advance(): Token {
    const token = this.tokens[this.current];
    this.current++;
    return token;
  }

  private consume(expected: TokenType): Token {
    const token = this.peek();
    if (token.type !== expected) {
      throw new Error(`Expected ${expected} but got ${token.type} at position ${token.position}`);
    }
    return this.advance();
  }

  private consumeOptional(expected: TokenType): boolean {
    if (this.peek().type === expected) {
      this.advance();
      return true;
    }
    return false;
  }
}