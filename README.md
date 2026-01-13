Mini RDBMS – Pesapal Junior Dev Challenge 2026
Overview

This project is a simple relational database management system (RDBMS) built as part of the Pesapal Junior Developer Challenge 2026.

The goal of the project is not to compete with production databases, but to demonstrate clear thinking, system design, and a practical understanding of how core database components work together.

The system supports basic table definitions, CRUD operations, primary and unique constraints, simple indexing, joins, and an interactive REPL.

Features

SQL-like interface

Table creation with typed columns

Primary key and unique constraints

CRUD operations (INSERT, SELECT, UPDATE, DELETE)

Basic hash-based indexing

Simple JOIN support

Interactive REPL

Trivial web application demonstrating usage

Architecture

The system is organized into distinct layers:

Catalog: Manages schemas, tables, columns, and constraints

Storage Engine: Stores rows in memory per table

Index Manager: Provides hash-based indexes for fast lookups

Parser: Converts SQL-like commands into an abstract syntax tree

Execution Engine: Executes parsed commands and enforces constraints

REPL: Provides an interactive command-line interface

This separation mirrors the structure of real-world databases while keeping the implementation minimal and readable.

Supported Commands (Subset)
CREATE TABLE users (id INT PRIMARY KEY, email TEXT UNIQUE);
INSERT INTO users VALUES (1, 'test@example.com');
SELECT * FROM users;
SELECT * FROM users WHERE id = 1;
UPDATE users SET email = 'new@example.com' WHERE id = 1;
DELETE FROM users WHERE id = 1;

SELECT * FROM orders JOIN users ON orders.user_id = users.id;

Design Trade-offs

To keep the system simple and focused, the following features were intentionally excluded:

Transactions and concurrency control

Disk persistence and recovery

Query optimization

Full SQL standard compliance

The focus is correctness, clarity, and explainability rather than performance.

Web Demo

A small Express-based web application demonstrates basic CRUD operations using the database engine. This confirms that the database can be embedded and used by real applications.

How to Run
npm install
npm run start


To start the REPL:

npm run repl

Future Improvements

Persistent storage

Better SQL parsing

Query optimization

Transaction support

More advanced indexing
