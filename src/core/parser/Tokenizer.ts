/**
 * Token types in our SQL dialect
 */
export enum TokenType {
  // Keywords
  CREATE = 'CREATE',
  TABLE = 'TABLE',
  DROP = 'DROP',
  INSERT = 'INSERT',
  INTO = 'INTO',
  VALUES = 'VALUES',
  SELECT = 'SELECT',
  FROM = 'FROM',
  WHERE = 'WHERE',
  UPDATE = 'UPDATE',
  SET = 'SET',
  DELETE = 'DELETE',
  JOIN = 'JOIN',
  ON = 'ON',
  AND = 'AND',
  OR = 'OR',
  
  // Data types
  INT = 'INT',
  TEXT = 'TEXT',
  BOOLEAN = 'BOOLEAN',
  
  // Constraints
  PRIMARY = 'PRIMARY',
  KEY = 'KEY',
  UNIQUE = 'UNIQUE',
  NOT = 'NOT',
  NULL = 'NULL',
  
  // Literals and identifiers
  IDENTIFIER = 'IDENTIFIER',
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  TRUE = 'TRUE',
  FALSE = 'FALSE',
  
  // Operators and punctuation
  STAR = '*',
  COMMA = ',',
  SEMICOLON = ';',
  LEFT_PAREN = '(',
  RIGHT_PAREN = ')',
  EQUAL = '=',
  NOT_EQUAL = '!=',
  LESS_THAN = '<',
  GREATER_THAN = '>',
  LESS_EQUAL = '<=',
  GREATER_EQUAL = '>=',
  DOT = '.',
  
  // Special
  EOF = 'EOF'
}

/**
 * Token representation
 */
export interface Token {
  type: TokenType;
  value: string;
  position: number;
}

/**
 * Simple tokenizer for our SQL dialect
 */
export class Tokenizer {
  private input: string;
  private position: number;
  private current: string;

  private keywords: Map<string, TokenType> = new Map([
    ['CREATE', TokenType.CREATE],
    ['TABLE', TokenType.TABLE],
    ['DROP', TokenType.DROP],
    ['INSERT', TokenType.INSERT],
    ['INTO', TokenType.INTO],
    ['VALUES', TokenType.VALUES],
    ['SELECT', TokenType.SELECT],
    ['FROM', TokenType.FROM],
    ['WHERE', TokenType.WHERE],
    ['UPDATE', TokenType.UPDATE],
    ['SET', TokenType.SET],
    ['DELETE', TokenType.DELETE],
    ['JOIN', TokenType.JOIN],
    ['ON', TokenType.ON],
    ['AND', TokenType.AND],
    ['OR', TokenType.OR],
    ['INT', TokenType.INT],
    ['TEXT', TokenType.TEXT],
    ['BOOLEAN', TokenType.BOOLEAN],
    ['PRIMARY', TokenType.PRIMARY],
    ['KEY', TokenType.KEY],
    ['UNIQUE', TokenType.UNIQUE],
    ['NOT', TokenType.NOT],
    ['NULL', TokenType.NULL],
    ['TRUE', TokenType.TRUE],
    ['FALSE', TokenType.FALSE]
  ]);

  constructor(input: string) {
    this.input = input;
    this.position = 0;
    this.current = input[0] || '';
  }

  /**
   * Tokenize the entire input
   */
  tokenize(): Token[] {
    const tokens: Token[] = [];
    
    while (this.current !== '') {
      this.skipWhitespace();
      
      if (this.current === '') break;

      const token = this.nextToken();
      if (token) {
        tokens.push(token);
      }
    }

    tokens.push({ type: TokenType.EOF, value: '', position: this.position });
    return tokens;
  }

  private nextToken(): Token | null {
    // Skip whitespace
    this.skipWhitespace();
    
    if (this.current === '') return null;

    const start = this.position;

    // String literals
    if (this.current === "'" || this.current === '"') {
      return this.readString();
    }

    // Numbers
    if (this.isDigit(this.current)) {
      return this.readNumber();
    }

    // Identifiers and keywords
    if (this.isAlpha(this.current)) {
      return this.readIdentifier();
    }

    // Operators and punctuation
    return this.readOperator();
  }

  private readString(): Token {
    const quote = this.current;
    const start = this.position;
    this.advance(); // Skip opening quote

    let value = '';
    while (this.current !== '' && this.current !== quote) {
      value += this.current;
      this.advance();
    }

    if (this.current === quote) {
      this.advance(); // Skip closing quote
    }

    return { type: TokenType.STRING, value, position: start };
  }

  private readNumber(): Token {
    const start = this.position;
    let value = '';

    while (this.isDigit(this.current)) {
      value += this.current;
      this.advance();
    }

    return { type: TokenType.NUMBER, value, position: start };
  }

  private readIdentifier(): Token {
    const start = this.position;
    let value = '';

    while (this.isAlphaNumeric(this.current)) {
      value += this.current;
      this.advance();
    }

    const upper = value.toUpperCase();
    const type = this.keywords.get(upper) || TokenType.IDENTIFIER;

    return { type, value, position: start };
  }

  private readOperator(): Token {
    const start = this.position;
    const char = this.current;

    this.advance();

    // Two-character operators
    if (char === '!' && this.current === '=') {
      this.advance();
      return { type: TokenType.NOT_EQUAL, value: '!=', position: start };
    }
    if (char === '<' && this.current === '=') {
      this.advance();
      return { type: TokenType.LESS_EQUAL, value: '<=', position: start };
    }
    if (char === '>' && this.current === '=') {
      this.advance();
      return { type: TokenType.GREATER_EQUAL, value: '>=', position: start };
    }

    // Single-character operators
    const operatorMap: Record<string, TokenType> = {
      '*': TokenType.STAR,
      ',': TokenType.COMMA,
      ';': TokenType.SEMICOLON,
      '(': TokenType.LEFT_PAREN,
      ')': TokenType.RIGHT_PAREN,
      '=': TokenType.EQUAL,
      '<': TokenType.LESS_THAN,
      '>': TokenType.GREATER_THAN,
      '.': TokenType.DOT
    };

    const type = operatorMap[char];
    if (type) {
      return { type, value: char, position: start };
    }

    throw new Error(`Unexpected character '${char}' at position ${start}`);
  }

  private skipWhitespace(): void {
    while (this.current === ' ' || this.current === '\t' || 
           this.current === '\n' || this.current === '\r') {
      this.advance();
    }
  }

  private advance(): void {
    this.position++;
    this.current = this.input[this.position] || '';
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
  }

  private isAlpha(char: string): boolean {
    return (char >= 'a' && char <= 'z') || 
           (char >= 'A' && char <= 'Z') || 
           char === '_';
  }

  private isAlphaNumeric(char: string): boolean {
    return this.isAlpha(char) || this.isDigit(char);
  }
}