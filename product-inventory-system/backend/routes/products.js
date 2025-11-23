const express = require('express');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const { db } = require('../database/init');
const upload = require('../middleware/upload');

const router = express.Router();


function getChangeType(oldStock, newStock) {
  const difference = newStock - oldStock;
  if (difference > 0) return 'INCREASE';
  if (difference < 0) return 'DECREASE';
  if (oldStock !== newStock) return 'UPDATE';
  return 'SET';
}

function validateProductData(data, isUpdate = false) {
  const errors = [];
  
  if (!data.name || data.name.trim().length === 0) {
    errors.push('Product name is required');
  }
  
  if (!data.unit || data.unit.trim().length === 0) {
    errors.push('Unit is required');
  }
  
  if (!data.category || data.category.trim().length === 0) {
    errors.push('Category is required');
  }
  
  if (!data.brand || data.brand.trim().length === 0) {
    errors.push('Brand is required');
  }
  
  if (data.stock === undefined || data.stock === null) {
    errors.push('Stock is required');
  } else if (isNaN(data.stock) || data.stock < 0) {
    errors.push('Stock must be a non-negative number');
  }
  
  return errors;
}


router.get('/', (req, res) => {
  const { category, search, brand, status, minStock, maxStock } = req.query;
  
  let query = `SELECT * FROM products`;
  let params = [];
  let conditions = [];

  if (search) {
    conditions.push(`(name LIKE ? OR brand LIKE ? OR category LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (category && category !== 'all') {
    conditions.push(`category = ?`);
    params.push(category);
  }

  if (brand && brand !== 'all') {
    conditions.push(`brand = ?`);
    params.push(brand);
  }

  if (status && status !== 'all') {
    conditions.push(`status = ?`);
    params.push(status);
  }

  if (minStock) {
    conditions.push(`stock >= ?`);
    params.push(parseInt(minStock));
  }

  if (maxStock) {
    conditions.push(`stock <= ?`);
    params.push(parseInt(maxStock));
  }

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(' AND ');
  }

  query += ` ORDER BY name`;

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});


router.get('/search', (req, res) => {
  const { name, category, brand } = req.query;
  
  if (!name && !category && !brand) {
    return res.status(400).json({ error: 'At least one search parameter is required' });
  }

  let query = `SELECT * FROM products WHERE 1=1`;
  let params = [];

  if (name) {
    query += ` AND name LIKE ?`;
    params.push(`%${name}%`);
  }

  if (category) {
    query += ` AND category LIKE ?`;
    params.push(`%${category}%`);
  }

  if (brand) {
    query += ` AND brand LIKE ?`;
    params.push(`%${brand}%`);
  }

  query += ` ORDER BY name`;

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});


router.get('/:id', (req, res) => {
  const { id } = req.params;

  db.get(`SELECT * FROM products WHERE id = ?`, [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(row);
  });
});


router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { 
    name, 
    unit, 
    category, 
    brand, 
    stock, 
    image, 
    changedBy = 'admin', 
    reason = 'Manual update' 
  } = req.body;

  
  const validationErrors = validateProductData(req.body, true);
  if (validationErrors.length > 0) {
    return res.status(400).json({ error: validationErrors.join(', ') });
  }

 
  db.get(`SELECT * FROM products WHERE id = ?`, [id], (err, currentProduct) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (!currentProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }

    db.get(
      `SELECT id FROM products WHERE LOWER(name) = LOWER(?) AND id != ?`,
      [name.trim(), id],
      (err, duplicate) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }

        if (duplicate) {
          return res.status(400).json({ error: 'Product name must be unique' });
        }

        
        const updateQuery = `
          UPDATE products 
          SET name = ?, unit = ?, category = ?, brand = ?, stock = ?, image = ?
          WHERE id = ?
        `;

        db.run(
          updateQuery,
          [name.trim(), unit.trim(), category.trim(), brand.trim(), parseInt(stock), image, id],
          function(err) {
            if (err) {
              return res.status(500).json({ error: err.message });
            }

            
            const changeType = getChangeType(currentProduct.stock, parseInt(stock));
            const logQuery = `
              INSERT INTO inventory_logs (productId, oldStock, newStock, changeType, changedBy, reason)
              VALUES (?, ?, ?, ?, ?, ?)
            `;
            
            db.run(logQuery, [
              id, 
              currentProduct.stock, 
              parseInt(stock), 
              changeType, 
              changedBy, 
              reason || `Stock updated from ${currentProduct.stock} to ${stock}`
            ], function(logErr) {
              if (logErr) {
                console.error('Error logging inventory change:', logErr);
              }

              
              db.get(`SELECT * FROM products WHERE id = ?`, [id], (err, row) => {
                if (err) {
                  return res.status(500).json({ error: err.message });
                }
                res.json(row);
              });
            });
          }
        );
      }
    );
  });
});


router.delete('/:id', (req, res) => {
  const { id } = req.params;
  const { confirm = false } = req.body;

  if (!confirm) {
    return res.status(400).json({ 
      error: 'Confirmation required. Set confirm=true in request body.' 
    });
  }

  db.run(`DELETE FROM products WHERE id = ?`, [id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ 
      message: 'Product deleted successfully',
      deletedId: parseInt(id)
    });
  });
});


router.post('/import', upload.single('csvFile'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No CSV file uploaded' });
  }

  const results = {
    added: 0,
    skipped: 0,
    errors: 0,
    duplicates: [],
    errorDetails: []
  };

  const products = [];

  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', (data) => {
      
      const validationErrors = validateProductData(data);
      if (validationErrors.length > 0) {
        results.errors++;
        results.errorDetails.push({
          row: data,
          errors: validationErrors
        });
        return;
      }

      products.push({
        name: data.name.trim(),
        unit: data.unit.trim(),
        category: data.category.trim(),
        brand: data.brand.trim(),
        stock: parseInt(data.stock) || 0,
        status: data.status || 'In Stock',
        image: data.image || ''
      });
    })
    .on('end', () => {
      let processed = 0;

      
      db.run('BEGIN TRANSACTION');

      products.forEach(product => {
       
        db.get(
          `SELECT id, name FROM products WHERE LOWER(name) = LOWER(?)`,
          [product.name],
          (err, existing) => {
            if (err) {
              results.errors++;
              results.errorDetails.push({
                product: product,
                error: err.message
              });
            } else if (existing) {
              results.skipped++;
              results.duplicates.push({
                name: product.name,
                existingId: existing.id,
                existingName: existing.name
              });
            } else {
              
              db.run(
                `INSERT INTO products (name, unit, category, brand, stock, status, image) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [product.name, product.unit, product.category, product.brand, 
                 product.stock, product.status, product.image],
                function(err) {
                  if (err) {
                    results.errors++;
                    results.errorDetails.push({
                      product: product,
                      error: err.message
                    });
                  } else {
                    results.added++;
                    
                    
                    const productId = this.lastID;
                    db.run(
                      `INSERT INTO inventory_logs (productId, oldStock, newStock, changeType, changedBy, reason)
                       VALUES (?, ?, ?, ?, ?, ?)`,
                      [productId, 0, product.stock, 'SET', 'csv-import', 'Initial import from CSV']
                    );
                  }
                }
              );
            }

            processed++;
            if (processed === products.length) {
              
              db.run('COMMIT', (commitErr) => {
                if (commitErr) {
                  console.error('Transaction commit error:', commitErr);
                  db.run('ROLLBACK');
                }
                
                
                fs.unlinkSync(req.file.path);
                res.json(results);
              });
            }
          }
        );
      });

      if (products.length === 0) {
        db.run('COMMIT', () => {
          fs.unlinkSync(req.file.path);
          res.json(results);
        });
      }
    })
    .on('error', (error) => {
      db.run('ROLLBACK');
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ 
        error: 'Error processing CSV file',
        details: error.message 
      });
    });
});


router.get('/export', (req, res) => {
  const { format = 'csv', includeHistory = 'false' } = req.query;

  if (format === 'csv') {
    db.all(`SELECT * FROM products ORDER BY name`, [], (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const csvHeaders = 'name,unit,category,brand,stock,status,image,created_at,updated_at\n';
      const csvData = rows.map(row => 
        `"${row.name}","${row.unit}","${row.category}","${row.brand}",${row.stock},"${row.status}","${row.image}","${row.created_at}","${row.updated_at}"`
      ).join('\n');

      const csvContent = csvHeaders + csvData;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=products-export.csv');
      res.send(csvContent);
    });
  } else if (format === 'json') {
    db.all(`SELECT * FROM products ORDER BY name`, [], (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=products-export.json');
      res.json(rows);
    });
  } else {
    res.status(400).json({ error: 'Unsupported format. Use "csv" or "json".' });
  }
});


router.get('/:id/history', (req, res) => {
  const { id } = req.params;
  const { limit = 50, offset = 0 } = req.query;

 
  db.get(`SELECT id FROM products WHERE id = ?`, [id], (err, product) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    db.all(
      `SELECT * FROM inventory_logs 
       WHERE productId = ? 
       ORDER BY timestamp DESC
       LIMIT ? OFFSET ?`,
      [id, parseInt(limit), parseInt(offset)],
      (err, rows) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }

       
        db.get(
          `SELECT COUNT(*) as total FROM inventory_logs WHERE productId = ?`,
          [id],
          (countErr, countResult) => {
            if (countErr) {
              console.error('Error getting count:', countErr);
            }

            res.json({
              history: rows,
              pagination: {
                total: countResult?.total || 0,
                limit: parseInt(limit),
                offset: parseInt(offset),
                hasMore: (countResult?.total || 0) > (parseInt(offset) + rows.length)
              }
            });
          }
        );
      }
    );
  });
});


router.get('/meta/categories', (req, res) => {
  db.all(`SELECT DISTINCT category FROM products ORDER BY category`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows.map(row => row.category));
  });
});


router.get('/meta/brands', (req, res) => {
  db.all(`SELECT DISTINCT brand FROM products ORDER BY brand`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows.map(row => row.brand));
  });
});


router.post('/bulk/update-stock', (req, res) => {
  const { updates, changedBy = 'admin', reason = 'Bulk stock update' } = req.body;

  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({ error: 'Updates array is required' });
  }

  db.run('BEGIN TRANSACTION');

  let processed = 0;
  const results = {
    updated: 0,
    errors: 0,
    details: []
  };

  updates.forEach(update => {
    const { productId, newStock } = update;

    if (!productId || newStock === undefined) {
      results.errors++;
      results.details.push({
        productId,
        error: 'Missing productId or newStock'
      });
      processed++;
      return;
    }

  
    db.get(`SELECT stock FROM products WHERE id = ?`, [productId], (err, product) => {
      if (err || !product) {
        results.errors++;
        results.details.push({
          productId,
          error: 'Product not found'
        });
      } else {
        
        db.run(
          `UPDATE products SET stock = ? WHERE id = ?`,
          [parseInt(newStock), productId],
          function(updateErr) {
            if (updateErr) {
              results.errors++;
              results.details.push({
                productId,
                error: updateErr.message
              });
            } else {
              results.updated++;
              
              
              const changeType = getChangeType(product.stock, parseInt(newStock));
              db.run(
                `INSERT INTO inventory_logs (productId, oldStock, newStock, changeType, changedBy, reason)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [productId, product.stock, newStock, changeType, changedBy, reason]
              );
            }
          }
        );
      }

      processed++;
      if (processed === updates.length) {
        db.run('COMMIT', (commitErr) => {
          if (commitErr) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: 'Transaction failed', details: commitErr.message });
          }
          res.json(results);
        });
      }
    });
  });
});


router.get('/meta/statistics', (req, res) => {
  const queries = {
    totalProducts: `SELECT COUNT(*) as count FROM products`,
    inStock: `SELECT COUNT(*) as count FROM products WHERE status = 'In Stock'`,
    outOfStock: `SELECT COUNT(*) as count FROM products WHERE status = 'Out of Stock'`,
    totalStockValue: `SELECT SUM(stock) as total FROM products`,
    categories: `SELECT category, COUNT(*) as count FROM products GROUP BY category`,
    lowStock: `SELECT COUNT(*) as count FROM products WHERE stock > 0 AND stock <= 10`
  };

  const results = {};
  let completed = 0;
  const totalQueries = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, query]) => {
    db.get(query, (err, row) => {
      if (err) {
        console.error(`Error in ${key} query:`, err);
      } else {
        results[key] = row.count !== undefined ? row.count : row;
      }

      completed++;
      if (completed === totalQueries) {
        res.json(results);
      }
    });
  });
});

module.exports = router;