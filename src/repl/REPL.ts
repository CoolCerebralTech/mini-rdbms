import * as readline from 'readline';
import { Database } from '../core/Database';
import { Row } from '../core/storage/Row';

/**
 * Interactive REPL for the database
 */
export class REPL {
  private db: Database;
  private rl: readline.Interface;

  constructor() {
    this.db = new Database('minidb');
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: 'db> '
    });
  }

  /**
   * Start the REPL
   */
  start(): void {
    this.printWelcome();
    this.rl.prompt();

    this.rl.on('line', (line: string) => {
      const input = line.trim();

      if (!input) {
        this.rl.prompt();
        return;
      }

      // Handle meta commands
      if (input.startsWith('.')) {
        this.handleMetaCommand(input);
      } else {
        // Execute SQL
        this.executeSQL(input);
      }

      this.rl.prompt();
    });

    this.rl.on('close', () => {
      console.log('\nGoodbye!');
      process.exit(0);
    });
  }

  private printWelcome(): void {
    console.log('='.repeat(60));
    console.log('Mini RDBMS - Pesapal Junior Developer Challenge 2026');
    console.log('='.repeat(60));
    console.log('Type SQL commands or .help for help');
    console.log();
  }

  private handleMetaCommand(cmd: string): void {
    const parts = cmd.split(' ');
    const command = parts[0];

    switch (command) {
      case '.help':
        this.showHelp();
        break;

      case '.tables':
        this.showTables();
        break;

      case '.describe':
      case '.desc':
        if (parts[1]) {
          console.log(this.db.describeTable(parts[1]));
        } else {
          console.log('Usage: .describe <table_name>');
        }
        break;

      case '.export':
        console.log(this.db.export());
        break;

      case '.clear':
        console.clear();
        break;

      case '.exit':
      case '.quit':
        this.rl.close();
        break;

      default:
        console.log(`Unknown command: ${command}`);
        console.log('Type .help for available commands');
    }
  }

  private executeSQL(sql: string): void {
    console.log();
    const result = this.db.execute(sql);

    if (!result.success) {
      console.log(`❌ Error: ${result.error}`);
    } else {
      if (result.message) {
        console.log(`✓ ${result.message}`);
      }

      if (result.rows && result.rows.length > 0) {
        this.displayTable(result.rows);
      } else if (result.rows && result.rows.length === 0) {
        console.log('  (No rows returned)');
      }

      if (result.rowCount !== undefined) {
        console.log(`  ${result.rowCount} row(s)`);
      }
    }
    console.log();
  }

  private showHelp(): void {
    console.log('\n=== SQL Commands ===');
    console.log('CREATE TABLE name (col1 TYPE, col2 TYPE PRIMARY KEY, ...)');
    console.log('DROP TABLE name');
    console.log('INSERT INTO name (col1, col2) VALUES (val1, val2)');
    console.log('SELECT * FROM name [WHERE condition]');
    console.log('SELECT * FROM t1 JOIN t2 ON t1.col = t2.col');
    console.log('UPDATE name SET col=val [WHERE condition]');
    console.log('DELETE FROM name [WHERE condition]');
    console.log('\n=== Data Types ===');
    console.log('INT, TEXT, BOOLEAN');
    console.log('\n=== Constraints ===');
    console.log('PRIMARY KEY, UNIQUE, NOT NULL');
    console.log('\n=== Meta Commands ===');
    console.log('.help          Show this help');
    console.log('.tables        List all tables');
    console.log('.describe <t>  Show table structure');
    console.log('.export        Export database as JSON');
    console.log('.clear         Clear screen');
    console.log('.exit          Exit REPL');
    console.log();
  }

  private showTables(): void {
    const tables = this.db.listTables();

    if (tables.length === 0) {
      console.log('\n  (No tables)');
    } else {
      console.log('\n=== Tables ===');
      for (const table of tables) {
        const count = this.db.getRowCount(table);
        console.log(`  ${table} (${count} rows)`);
      }
    }
    console.log();
  }

  private displayTable(rows: Row[]): void {
    if (rows.length === 0) return;

    // Get all columns
    const columns = Object.keys(rows[0]);

    // Calculate column widths
    const widths: Record<string, number> = {};
    for (const col of columns) {
      widths[col] = Math.max(
        col.length,
        ...rows.map(row => String(row[col] ?? 'NULL').length)
      );
    }

    // Print header
    const header = columns.map(col => col.padEnd(widths[col])).join(' | ');
    console.log('  ' + header);
    console.log('  ' + columns.map(col => '-'.repeat(widths[col])).join('-+-'));

    // Print rows
    for (const row of rows) {
      const rowStr = columns
        .map(col => String(row[col] ?? 'NULL').padEnd(widths[col]))
        .join(' | ');
      console.log('  ' + rowStr);
    }
  }
}

// Run if executed directly
if (require.main === module) {
  const repl = new REPL();
  repl.start();
}