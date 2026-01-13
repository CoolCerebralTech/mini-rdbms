import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { Database } from '../core/Database';

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
const db = new Database('webdb');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../../public')));

// Initialize demo data
function initializeDatabase() {
  try {
    // Create users table
    db.execute(`
      CREATE TABLE users (
        id INT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE
      )
    `);

    // Insert sample users
    db.execute("INSERT INTO users (name, email) VALUES ('Alice Johnson', 'alice@example.com')");
    db.execute("INSERT INTO users (name, email) VALUES ('Bob Smith', 'bob@example.com')");
    db.execute("INSERT INTO users (name, email) VALUES ('Charlie Brown', 'charlie@example.com')");

    console.log('✓ Database initialized with sample data');
  } catch (error: any) {
    console.log('Note: Database may already be initialized');
  }
}

initializeDatabase();

// API Routes

// Execute arbitrary SQL
app.post('/api/query', (req: Request, res: Response) => {
  try {
    const { sql } = req.body;

    if (!sql) {
      return res.status(400).json({ success: false, error: 'SQL query is required' });
    }

    const result = db.execute(sql);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// List tables
app.get('/api/tables', (req: Request, res: Response) => {
  try {
    const tables = db.listTables();
    res.json({
      success: true,
      data: tables.map(name => ({ name, rowCount: db.getRowCount(name) }))
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Describe table
app.get('/api/tables/:name', (req: Request, res: Response) => {
  try {
    const description = db.describeTable(req.params.name);
    res.json({ success: true, description });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// CRUD for users

// Get all users
app.get('/api/users', (req: Request, res: Response) => {
  try {
    const result = db.execute('SELECT * FROM users');
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user by ID
app.get('/api/users/:id', (req: Request, res: Response) => {
  try {
    const result = db.execute(`SELECT * FROM users WHERE id = ${req.params.id}`);

    if (result.success && result.rows && result.rows.length > 0) {
      res.json({ success: true, data: result.rows[0] });
    } else {
      res.status(404).json({ success: false, error: 'User not found' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create user
app.post('/api/users', (req: Request, res: Response) => {
  try {
    const { name, email } = req.body;

    if (!name || !email) {
      return res.status(400).json({ success: false, error: 'Name and email are required' });
    }

    const result = db.execute(
      `INSERT INTO users (name, email) VALUES ('${name}', '${email}')`
    );

    res.status(201).json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update user
app.put('/api/users/:id', (req: Request, res: Response) => {
  try {
    const { name, email } = req.body;
    const updates: string[] = [];

    if (name) updates.push(`name = '${name}'`);
    if (email) updates.push(`email = '${email}'`);

    if (updates.length === 0) {
      return res.status(400).json({ success: false, error: 'No updates provided' });
    }

    const result = db.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ${req.params.id}`
    );

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete user
app.delete('/api/users/:id', (req: Request, res: Response) => {
  try {
    const result = db.execute(`DELETE FROM users WHERE id = ${req.params.id}`);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export database
app.get('/api/export', (req: Request, res: Response) => {
  try {
    const data = db.export();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=database.json');
    res.send(data);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`🚀 Mini RDBMS Server running on http://localhost:${PORT}`);
  console.log('='.repeat(60));
  console.log('\nAPI Endpoints:');
  console.log('  POST   /api/query         - Execute SQL query');
  console.log('  GET    /api/tables        - List all tables');
  console.log('  GET    /api/users         - Get all users');
  console.log('  POST   /api/users         - Create user');
  console.log('  PUT    /api/users/:id     - Update user');
  console.log('  DELETE /api/users/:id     - Delete user');
  console.log('  GET    /api/export        - Export database');
  console.log();
});