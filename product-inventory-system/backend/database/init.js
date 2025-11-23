const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'inventory.db');
const db = new sqlite3.Database(dbPath);


db.run('PRAGMA foreign_keys = ON');

function initializeDatabase() {
  db.serialize(() => {
    
    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      unit TEXT NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL,
      stock INTEGER DEFAULT 0 CHECK(stock >= 0),
      status TEXT DEFAULT 'In Stock' CHECK(status IN ('In Stock', 'Out of Stock')),
      image TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    
    db.run(`CREATE TABLE IF NOT EXISTS inventory_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      productId INTEGER NOT NULL,
      oldStock INTEGER NOT NULL,
      newStock INTEGER NOT NULL,
      changeType TEXT CHECK(changeType IN ('INCREASE', 'DECREASE', 'UPDATE', 'SET')),
      changedBy TEXT DEFAULT 'admin',
      reason TEXT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (productId) REFERENCES products(id) ON DELETE CASCADE
    )`);

   
    db.run(`CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT
    )`);

    
    db.run(`CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT
    )`);

    
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_name ON products(name)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_products_status ON products(status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_inventory_logs_productId ON inventory_logs(productId)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_inventory_logs_timestamp ON inventory_logs(timestamp)`);

   
    db.run(`INSERT OR IGNORE INTO categories (name, description) VALUES 
      ('Electronics', 'Electronic devices and accessories'),
      ('Stationery', 'Office and school supplies'),
      ('Furniture', 'Office and home furniture'),
      ('Clothing', 'Apparel and accessories'),
      ('Food', 'Food and beverages'),
      ('Books', 'Books and publications'),
      ('Sports', 'Sports equipment'),
      ('Health', 'Health and beauty products')
    `);

    
    db.run(`INSERT OR IGNORE INTO brands (name, description) VALUES 
      ('Dell', 'Dell Computers and Accessories'),
      ('Logitech', 'Logitech peripherals'),
      ('Samsung', 'Samsung Electronics'),
      ('Apple', 'Apple Inc. products'),
      ('Moleskine', 'Moleskine notebooks'),
      ('Pilot', 'Pilot pens'),
      ('Nike', 'Nike sports apparel'),
      ('Sony', 'Sony electronics')
    `);

    
    db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
      if (row.count === 0) {
        const sampleProducts = [
          ['MacBook Pro 16"', 'piece', 'Electronics', 'Apple', 15, 'In Stock', 'macbook-pro.jpg'],
          ['Wireless Mouse MX', 'piece', 'Electronics', 'Logitech', 45, 'In Stock', 'logitech-mouse.jpg'],
          ['Classic Notebook', 'piece', 'Stationery', 'Moleskine', 0, 'Out of Stock', 'moleskine-notebook.jpg'],
          ['G2 Pen Set', 'box', 'Stationery', 'Pilot', 23, 'In Stock', 'pilot-pens.jpg'],
          ['4K Monitor 32"', 'piece', 'Electronics', 'Samsung', 8, 'In Stock', 'samsung-monitor.jpg'],
          ['Office Chair', 'piece', 'Furniture', 'IKEA', 12, 'In Stock', 'office-chair.jpg'],
          ['Running Shoes', 'pair', 'Sports', 'Nike', 30, 'In Stock', 'nike-shoes.jpg'],
          ['Wireless Earbuds', 'piece', 'Electronics', 'Sony', 0, 'Out of Stock', 'sony-earbuds.jpg']
        ];

        const insertStmt = db.prepare(`INSERT INTO products 
          (name, unit, category, brand, stock, status, image) 
          VALUES (?, ?, ?, ?, ?, ?, ?)`);

        sampleProducts.forEach(product => {
          insertStmt.run(product, function(err) {
            if (err) {
              console.error('Error inserting sample product:', err);
            } else {
              
              const productId = this.lastID;
              const logStmt = db.prepare(`INSERT INTO inventory_logs 
                (productId, oldStock, newStock, changeType, changedBy, reason) 
                VALUES (?, ?, ?, ?, ?, ?)`);
              
              logStmt.run(
                productId, 
                0, 
                product[4], 
                'SET', 
                'system', 
                'Initial stock setup'
              );
              logStmt.finalize();
            }
          });
        });

        insertStmt.finalize();
        console.log('Sample data inserted with initial inventory logs');
      }
    });

    
    db.run(`CREATE TRIGGER IF NOT EXISTS update_products_timestamp 
            AFTER UPDATE ON products
            FOR EACH ROW
            BEGIN
                UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = OLD.id;
            END`);

    
    db.run(`CREATE TRIGGER IF NOT EXISTS update_product_status 
            AFTER UPDATE OF stock ON products
            FOR EACH ROW
            BEGIN
                UPDATE products 
                SET status = CASE 
                    WHEN NEW.stock > 0 THEN 'In Stock' 
                    ELSE 'Out of Stock' 
                END
                WHERE id = OLD.id;
            END`);

    console.log('Database schema initialized successfully');
  });
}


function getSchemaInfo() {
  return new Promise((resolve, reject) => {
    const schemaInfo = {};

    db.all(`SELECT name FROM sqlite_master WHERE type='table'`, (err, tables) => {
      if (err) {
        reject(err);
        return;
      }

      let tablesProcessed = 0;

      tables.forEach(table => {
        const tableName = table.name;
        
        db.all(`PRAGMA table_info(${tableName})`, (err, columns) => {
          if (err) {
            console.error(`Error getting schema for ${tableName}:`, err);
          } else {
            schemaInfo[tableName] = columns.map(col => ({
              name: col.name,
              type: col.type,
              notnull: col.notnull === 1,
              defaultValue: col.dflt_value,
              pk: col.pk === 1
            }));
          }

          tablesProcessed++;
          if (tablesProcessed === tables.length) {
            resolve(schemaInfo);
          }
        });
      });

      if (tables.length === 0) {
        resolve(schemaInfo);
      }
    });
  });
}

module.exports = { db, initializeDatabase, getSchemaInfo };