const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { app } = require('electron');

class Database {
  constructor() {
    const dbPath = path.join(app.getPath('userData'), 'pos_database.db');
    this.db = new sqlite3.Database(dbPath);
  }

  initialize() {
    this.db.serialize(() => {
      // Products table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          barcode TEXT UNIQUE,
          price REAL NOT NULL,
          cost REAL DEFAULT 0,
          stock INTEGER DEFAULT 0,
          category TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Transactions table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          transaction_number TEXT UNIQUE,
          total_amount REAL NOT NULL,
          payment_method TEXT DEFAULT 'cash',
          customer_name TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Transaction items table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS transaction_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          transaction_id INTEGER,
          product_id INTEGER,
          quantity INTEGER NOT NULL,
          unit_price REAL NOT NULL,
          subtotal REAL NOT NULL,
          FOREIGN KEY (transaction_id) REFERENCES transactions(id),
          FOREIGN KEY (product_id) REFERENCES products(id)
        )
      `);

      // Settings table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT
        )
      `);

      // Insert default settings
      this.db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES ('shop_name', 'My Shop')`);
      this.db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES ('currency', '$')`);
      this.db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES ('tax_rate', '0')`);
    });
  }

  // Product methods
  getProducts() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM products ORDER BY name', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  addProduct(product) {
    return new Promise((resolve, reject) => {
      const { name, barcode, price, cost, stock, category } = product;
      this.db.run(
        'INSERT INTO products (name, barcode, price, cost, stock, category) VALUES (?, ?, ?, ?, ?, ?)',
        [name, barcode, price, cost, stock, category],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, ...product });
        }
      );
    });
  }

  updateProduct(id, product) {
    return new Promise((resolve, reject) => {
      const { name, barcode, price, cost, stock, category } = product;
      this.db.run(
        'UPDATE products SET name=?, barcode=?, price=?, cost=?, stock=?, category=? WHERE id=?',
        [name, barcode, price, cost, stock, category, id],
        function(err) {
          if (err) reject(err);
          else resolve({ id, ...product });
        }
      );
    });
  }

  deleteProduct(id) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM products WHERE id=?', [id], function(err) {
        if (err) reject(err);
        else resolve(this.changes > 0);
      });
    });
  }

  // Transaction methods
  saveTransaction(transaction) {
    return new Promise((resolve, reject) => {
      const { transactionNumber, totalAmount, paymentMethod, customerName, items } = transaction;
      
      this.db.serialize(() => {
        this.db.run(
          'INSERT INTO transactions (transaction_number, total_amount, payment_method, customer_name) VALUES (?, ?, ?, ?)',
          [transactionNumber, totalAmount, paymentMethod, customerName],
          function(err) {
            if (err) {
              reject(err);
              return;
            }
            
            const transactionId = this.lastID;
            const stmt = this.db.prepare(
              'INSERT INTO transaction_items (transaction_id, product_id, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?)'
            );
            
            items.forEach(item => {
              stmt.run(transactionId, item.productId, item.quantity, item.unitPrice, item.subtotal);
            });
            
            stmt.finalize();
            resolve({ id: transactionId, ...transaction });
          }
        );
      });
    });
  }

  getTransactions() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM transactions ORDER BY created_at DESC LIMIT 100', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  getTransactionDetails(transactionId) {
    return new Promise((resolve, reject) => {
      this.db.all(`
        SELECT ti.*, p.name as product_name 
        FROM transaction_items ti 
        JOIN products p ON ti.product_id = p.id 
        WHERE ti.transaction_id = ?
      `, [transactionId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // Report methods
  getDailySales(date) {
    return new Promise((resolve, reject) => {
      const startDate = date + ' 00:00:00';
      const endDate = date + ' 23:59:59';
      this.db.get(
        'SELECT SUM(total_amount) as total, COUNT(*) as count FROM transactions WHERE created_at BETWEEN ? AND ?',
        [startDate, endDate],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });
  }

  getSalesReport(startDate, endDate) {
    return new Promise((resolve, reject) => {
      this.db.all(
        `SELECT DATE(created_at) as date, SUM(total_amount) as total, COUNT(*) as count 
         FROM transactions 
         WHERE DATE(created_at) BETWEEN ? AND ? 
         GROUP BY DATE(created_at)`,
        [startDate, endDate],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  close() {
    this.db.close();
  }
}

module.exports = Database;
