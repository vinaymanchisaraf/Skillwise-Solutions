const { db, getSchemaInfo } = require('./init');

async function verifySchema() {
  try {
    const schema = await getSchemaInfo();
    
    console.log('📊 Database Schema Verification');
    console.log('=' .repeat(50));
    
    for (const [tableName, columns] of Object.entries(schema)) {
      console.log(`\n📋 Table: ${tableName}`);
      console.log('-'.repeat(30));
      
      columns.forEach(col => {
        const constraints = [];
        if (col.pk) constraints.push('PRIMARY KEY');
        if (col.notnull) constraints.push('NOT NULL');
        if (col.defaultValue) constraints.push(`DEFAULT ${col.defaultValue}`);
        
        console.log(`  ${col.name} (${col.type}) ${constraints.join(' ')}`);
      });
    }
    
    
    db.get("SELECT COUNT(*) as productCount FROM products", (err, row) => {
      console.log(`\n📈 Sample Data: ${row.productCount} products`);
    });
    
    db.get("SELECT COUNT(*) as logCount FROM inventory_logs", (err, row) => {
      console.log(`📈 Inventory Logs: ${row.logCount} entries`);
    });
    
  } catch (error) {
    console.error('Error verifying schema:', error);
  }
}


if (require.main === module) {
  verifySchema();
}

module.exports = { verifySchema };