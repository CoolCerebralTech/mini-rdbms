import { Database } from '../core/Database';

let passed = 0;
let failed = 0;

function test(description: string, fn: () => void): void {
  try {
    fn();
    console.log(`✅ ${description}`);
    passed++;
  } catch (error: any) {
    console.log(`❌ ${description}`);
    console.log(`   Error: ${error.message}`);
    failed++;
  }
}

// Helper to check conditions safely
function assert(condition: any, message: string = 'Assertion failed'): void {
  if (!condition) {
    throw new Error(message);
  }
}

console.log('🧪 Running Mini RDBMS Tests...\n');

const db = new Database('testdb');

// Test 1: Create table
test('CREATE TABLE with constraints', () => {
  const result = db.execute(`
    CREATE TABLE users (
      id INT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE
    )
  `);
  assert(result.success, 'Table creation should succeed');
  assert(db.listTables().includes('users'), 'Users table should exist');
});

// Test 2: Insert data
test('INSERT row', () => {
  const result = db.execute("INSERT INTO users (name, email) VALUES ('Alice', 'alice@test.com')");
  assert(result.success, 'Insert should succeed');
  assert(result.rows && result.rows.length === 1, 'Should return inserted row');
});

// Test 3: Select all
test('SELECT all rows', () => {
  const result = db.execute('SELECT * FROM users');
  assert(result.success, 'Select should succeed');
  assert(result.rows && result.rows.length === 1, 'Should have 1 row');
  if (result.rows) {
      assert(result.rows[0].name === 'Alice', 'Name should be Alice');
  }
});

// Test 4: Insert multiple
test('INSERT multiple rows', () => {
  db.execute("INSERT INTO users (name, email) VALUES ('Bob', 'bob@test.com')");
  db.execute("INSERT INTO users (name, email) VALUES ('Charlie', 'charlie@test.com')");
  
  const result = db.execute('SELECT * FROM users');
  assert(result.rows && result.rows.length === 3, 'Should have 3 rows');
});

// Test 5: WHERE clause
test('SELECT with WHERE clause', () => {
  const result = db.execute("SELECT * FROM users WHERE name = 'Bob'");
  assert(result.success, 'Query should succeed');
  assert(result.rows && result.rows.length === 1, 'Should return 1 row');
  if (result.rows) {
      assert(result.rows[0].name === 'Bob', 'Should be Bob');
  }
});

// Test 6: WHERE with comparison
test('SELECT with comparison operators', () => {
  const result = db.execute('SELECT * FROM users WHERE id > 1');
  assert(result.success, 'Query should succeed');
  assert(result.rows && result.rows.length >= 1, 'Should return rows');
});

// Test 7: Select specific columns
test('SELECT specific columns', () => {
  const result = db.execute('SELECT name, email FROM users');
  assert(result.success, 'Query should succeed');
  if (result.rows && result.rows[0]) {
      // Use standard Object checks to avoid prototype issues
      assert(result.rows[0].name !== undefined, 'Should have name');
      assert(result.rows[0].email !== undefined, 'Should have email');
      assert(result.rows[0].id === undefined, 'Should not have id');
  } else {
      assert(false, 'Rows should exist');
  }
});

// Test 8: Update
test('UPDATE rows', () => {
  const result = db.execute("UPDATE users SET email = 'newemail@test.com' WHERE name = 'Alice'");
  assert(result.success, 'Update should succeed');
  
  const check = db.execute("SELECT * FROM users WHERE name = 'Alice'");
  if (check.rows) {
      assert(check.rows[0].email === 'newemail@test.com', 'Email should be updated');
  }
});

// Test 9: Delete
test('DELETE rows', () => {
  const result = db.execute("DELETE FROM users WHERE name = 'Charlie'");
  assert(result.success, 'Delete should succeed');
  
  const check = db.execute('SELECT * FROM users');
  assert(check.rows && check.rows.length === 2, 'Should have 2 rows left');
});

// Test 10: Primary key uniqueness
test('PRIMARY KEY uniqueness constraint', () => {
  db.execute("INSERT INTO users (id, name, email) VALUES (10, 'Test', 'test@test.com')");
  
  const result = db.execute("INSERT INTO users (id, name, email) VALUES (10, 'Test2', 'test2@test.com')");
  assert(!result.success, 'Should fail due to duplicate primary key');
  
  // Case insensitive check
  const err = (result.error || "").toLowerCase();
  assert(err.includes('duplicate') || err.includes('unique'), 'Error should mention duplicate/unique');
});

// Test 11: Unique constraint (The one that was failing)
test('UNIQUE constraint enforcement', () => {
  // Try to insert 'David' with 'newemail@test.com' which belongs to Alice now
  const result = db.execute("INSERT INTO users (name, email) VALUES ('David', 'newemail@test.com')");
  
  if (result.success) {
      throw new Error("Insert should have failed but succeeded!");
  }

  // Case insensitive check for 'unique' OR 'duplicate'
  const err = (result.error || "").toLowerCase();
  if (!err.includes('unique') && !err.includes('duplicate')) {
      throw new Error(`Expected error to mention 'unique' or 'duplicate', got: '${result.error}'`);
  }
});

// Test 12: NOT NULL constraint
test('NOT NULL constraint', () => {
  const result = db.execute("INSERT INTO users (email) VALUES ('nonull@test.com')");
  assert(!result.success, 'Should fail due to null name');
  const err = (result.error || "").toLowerCase();
  assert(err.includes('null'), 'Error should mention null');
});

// Test 13: Create second table for join
test('CREATE second table for JOIN', () => {
  db.execute(`
    CREATE TABLE orders (
      id INT PRIMARY KEY,
      user_id INT,
      product TEXT
    )
  `);
  
  db.execute("INSERT INTO orders (user_id, product) VALUES (1, 'Laptop')");
  db.execute("INSERT INTO orders (user_id, product) VALUES (1, 'Mouse')");
  db.execute("INSERT INTO orders (user_id, product) VALUES (2, 'Keyboard')");
  
  const result = db.execute('SELECT * FROM orders');
  assert(result.rows && result.rows.length === 3, 'Should have 3 orders');
});

// Test 14: Simple join
test('JOIN operation', () => {
  const result = db.execute('SELECT * FROM users JOIN orders ON users.id = orders.user_id');
  assert(result.success, 'JOIN should succeed');
  assert(result.rows && result.rows.length > 0, 'Should return joined rows');
  
  if (result.rows && result.rows[0]) {
    // Normalization ensures lowercase keys
    assert(result.rows[0]['users.name'] !== undefined, 'Should have users.name');
    assert(result.rows[0]['orders.product'] !== undefined, 'Should have orders.product');
  }
});

// Test 15: Drop table
test('DROP TABLE', () => {
  db.execute('CREATE TABLE temp (id INT PRIMARY KEY)');
  assert(db.listTables().includes('temp'), 'Temp table should exist');
  
  const result = db.execute('DROP TABLE temp');
  assert(result.success, 'DROP should succeed');
  assert(!db.listTables().includes('temp'), 'Temp table should not exist');
});

// Test 16: Export/Import
test('Export and import database', () => {
  const exported = db.export();
  assert(typeof exported === 'string', 'Export should return string');
  
  const newDb = new Database('imported');
  newDb.import(exported);
  
  assert(newDb.listTables().includes('users'), 'Imported DB should have users table');
  assert(newDb.listTables().includes('orders'), 'Imported DB should have orders table');
});

// Test 17: Multiple WHERE conditions with AND
test('WHERE with AND operator', () => {
  const result = db.execute('SELECT * FROM users WHERE id > 0 AND name = \'Alice\'');
  assert(result.success, 'Query should succeed');
  assert(result.rows && result.rows.length === 1, 'Should return 1 row');
});

// Test 18: Auto-increment primary key
test('Auto-increment PRIMARY KEY', () => {
  const result = db.execute("INSERT INTO users (name, email) VALUES ('Eve', 'eve@test.com')");
  assert(result.success, 'Insert should succeed');
  if (result.rows && result.rows[0]) {
    assert(result.rows[0].id > 0, 'Should have auto-generated ID');
  }
});

// Print results
console.log('\n' + '='.repeat(60));
console.log(`Tests completed: ${passed + failed}`);
console.log(`✅ Passed: ${passed}`);
console.log(`❌ Failed: ${failed}`);
console.log('='.repeat(60));

process.exit(failed > 0 ? 1 : 0);