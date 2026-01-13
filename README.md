# Mini RDBMS – Pesapal Junior Developer Challenge 2026

## Overview

This project is a functional, relational database management system (RDBMS) built from scratch in TypeScript. It was developed as part of the **Pesapal Junior Developer Challenge 2026**.

The primary goal of this project is to demonstrate **Systems Thinking** and **Engineering Fundamentals**. It is not designed to replace production databases (like PostgreSQL or MySQL), but rather to showcase:

- **Internal Architecture:** How parsers, catalogs, executors, and storage engines interact.
- **Data Structures:** Using Hash Maps for indexing and O(1) lookups.
- **Algorithm Design:** Implementing recursive descent parsing and nested-loop joins.
- **Clean Code:** TypeScript best practices, strict typing, and separation of concerns.

## Features

✅ **SQL Dialect Support**
- `CREATE TABLE` with column typing and constraints.
- `INSERT` with auto-incrementing primary keys.
- `SELECT` with `WHERE` filtering (AND/OR logic) and column projection.
- `UPDATE` and `DELETE` with predicates.
- `DROP TABLE` for schema management.
- `JOIN` support (Inner Join) for connecting tables.

✅ **Data Types & Constraints**
- **Types:** `INT`, `TEXT`, `BOOLEAN`.
- **Primary Keys:** Enforced uniqueness and auto-increment generation.
- **Unique Constraints:** Enforced via Hash Indexes.
- **Not Null:** Strict schema validation during insertion.

✅ **Performance**
- **Hash Indexing:** O(1) lookup speed for Primary Keys and Unique columns.
- **In-Memory Storage:** Fast read/write operations using JavaScript objects.

✅ **Interfaces**
- **CLI / REPL:** Interactive command-line shell with history.
- **REST API:** Express.js server for programmatic access.
- **Web Demo:** Endpoints to integrate with frontend applications.

## Architecture

The system is organized into distinct layers following the **Separation of Concerns** principle:

┌─────────────────────────────────────┐
│ Interfaces │
│ (REPL CLI, REST API, Test Suite) │
└─────────────────────────────────────┘
↓
┌─────────────────────────────────────┐
│ Parser Layer │
│ (Tokenizer → AST → Normalizer) │
└─────────────────────────────────────┘
↓
┌─────────────────────────────────────┐
│ Execution Layer │
│ (Orchestrates Logic & Validation) │
└─────────────────────────────────────┘
↓
┌─────────────────────────────────────┐
│ Storage Subsystem │
│ Catalog | Data Store | Indexes │
└─────────────────────────────────────┘

### Component Details

1.  **Parser (`src/core/parser`)**:
    *   **Tokenizer:** Lexical analysis converting raw SQL strings into tokens.
    *   **Parser:** Recursive descent parser converting tokens into an Abstract Syntax Tree (AST).
    *   **Normalization:** Handles case-insensitivity (e.g., `SELECT` vs `select`).

2.  **Catalog (`src/core/catalog`)**:
    *   Acts as the "Source of Truth" for schema definitions.
    *   Validates table existence and column metadata.

3.  **Storage Engine (`src/core/storage`)**:
    *   Manages row-based data in memory.
    *   Handles `INSERT`, `UPDATE`, `DELETE` low-level operations.
    *   Enforces data type coercion and schema validation.

4.  **Index Manager (`src/core/index`)**:
    *   Maintains `Map`-based hash indexes for unique columns.
    *   Ensures O(1) constraints checks before data insertion.

## Supported SQL Commands

### Schema Operations
```sql
CREATE TABLE users (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE
);

DROP TABLE users;
Data Operations
SQL
INSERT INTO users (name, email) VALUES ('Alice', 'alice@example.com');

SELECT * FROM users WHERE id = 1;
SELECT name FROM users WHERE name = 'Alice' AND id > 0;

UPDATE users SET email = 'new@example.com' WHERE name = 'Alice';
DELETE FROM users WHERE id = 1;
Relationships
SQL
SELECT * FROM orders 
JOIN users ON orders.user_id = users.id;
Design Trade-offs

To complete the challenge within the timeframe while maintaining high code quality, specific architectural choices were made:

1. In-Memory vs. Disk Storage

Choice: In-Memory.

Reasoning: Disk I/O, paging, and B-Tree serialization are complex topics. Using in-memory storage allowed the focus to remain on logic correctness (parsing, joining, constraint enforcement) rather than file system management.

2. Nested Loop Join

Choice: Simple Nested Loop Join O(N*M).

Reasoning: While inefficient for massive datasets (where Hash Join or Merge Join is preferred), it is statistically correct and easiest to implement bug-free for a proof-of-concept.

3. No Transactions (ACID)

Choice: Auto-commit per statement.

Reasoning: Implementing atomic transactions requires a Write-Ahead Log (WAL) and complex locking mechanisms, which were out of scope for this challenge.

Installation & Usage
Prerequisites

Node.js (v18 or higher)
npm
Setup
# Install dependencies
npm install

# Build the TypeScript project
npm run build
1. Interactive REPL (Command Line)

Start the SQL shell to interact with the database directly.
npm run repl

2. Run Test Suite

Run the comprehensive test suite (18 unit/integration tests).

npm test
3. Web Server & API

Start the Express server on port 3000.

API Reference

When the web server is running (npm run web), you can interact via HTTP:

Method	Endpoint	Description
POST	/api/query	Execute raw SQL. Body: {"sql": "SELECT..."}
GET	/api/tables	List all tables and row counts.
GET	/api/users	Demo endpoint: Get all users.
POST	/api/users	Demo endpoint: Create a user.
GET	/api/export	Download database state as JSON.
Project Structure
src/
├── core/
│   ├── catalog/         # Schema & Column definitions
│   ├── executor/        # Logic for INSERT, SELECT, JOIN, etc.
│   ├── index/           # HashIndex implementation
│   ├── parser/          # Tokenizer & Recursive Descent Parser
│   ├── storage/         # Row data & Storage Engine
│   └── Database.ts      # Main entry point
├── repl/                # Interactive CLI implementation
├── test/                # Unit & Integration tests
├── web/                 # Express.js REST API
└── index.ts             # Application entry point
Future Enhancements

Given more time, the following features would be prioritized:

Persistence: Implementing a B-Tree structure to save data to binary files on disk.

Query Planner: A simple optimizer to reorder joins for efficiency.

Aggregates: Support for COUNT(), SUM(), and GROUP BY.
