import { Database } from './core/Database';

/**
 * Main entry point for the Mini RDBMS
 * Demonstrates basic usage of the database system
 */
function main() {
  console.log('='.repeat(60));
  console.log('Mini RDBMS - Pesapal Junior Developer Challenge 2026');
  console.log('='.repeat(60));
  console.log();

  // Create database instance
  const db = new Database('demo');

  // Create a table
  console.log('Creating users table...');
  let result = db.execute(`
    CREATE TABLE users (
      id INT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE
    )
  `);
  console.log(`  ${result.message}\n`);

  // Insert some data
  console.log('Inserting data...');
  db.execute("INSERT INTO users (name, email) VALUES ('Alice Johnson', 'alice@example.com')");
  db.execute("INSERT INTO users (name, email) VALUES ('Bob Smith', 'bob@example.com')");
  db.execute("INSERT INTO users (name, email) VALUES ('Charlie Brown', 'charlie@example.com')");
  console.log('  3 users inserted\n');

  // Query all users
  console.log('Querying all users:');
  result = db.execute('SELECT * FROM users');
  if (result.rows) {
    displayTable(result.rows);
  }

  // Query with WHERE
  console.log('\nQuerying users with id > 1:');
  result = db.execute('SELECT * FROM users WHERE id > 1');
  if (result.rows) {
    displayTable(result.rows);
  }

  // Update a record
  console.log('\nUpdating Alice\'s email...');
  result = db.execute("UPDATE users SET email = 'alice.new@example.com' WHERE name = 'Alice Johnson'");
  console.log(`  ${result.message}\n`);

  // Create orders table
  console.log('Creating orders table...');
  db.execute(`
    CREATE TABLE orders (
      id INT PRIMARY KEY,
      user_id INT,
      product TEXT,
      amount INT
    )
  `);
  console.log('  Table created\n');

  // Insert orders
  console.log('Inserting orders...');
  db.execute("INSERT INTO orders (user_id, product, amount) VALUES (1, 'Laptop', 999)");
  db.execute("INSERT INTO orders (user_id, product, amount) VALUES (1, 'Mouse', 29)");
  db.execute("INSERT INTO orders (user_id, product, amount) VALUES (2, 'Keyboard', 79)");
  console.log('  3 orders inserted\n');

  // Join query
  console.log('Querying users with their orders (JOIN):');
  result = db.execute('SELECT * FROM users JOIN orders ON users.id = orders.user_id');
  if (result.rows) {
    displayTable(result.rows);
  }

  // Show table info
  console.log('\nDatabase tables:');
  for (const tableName of db.listTables()) {
    console.log(`  - ${tableName} (${db.getRowCount(tableName)} rows)`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('Demo completed successfully!');
  console.log('\nTry the interactive REPL: npm run repl');
  console.log('Or start the web server: npm run web');
  console.log('='.repeat(60));
}

function displayTable(rows: any[]) {
  if (rows.length === 0) {
    console.log('  (No rows)');
    return;
  }

  const columns = Object.keys(rows[0]);
  const widths: Record<string, number> = {};

  // Calculate column widths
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

  console.log(`  (${rows.length} rows)`);
}

// Run main if executed directly
if (require.main === module) {
  main();
}

export { main };