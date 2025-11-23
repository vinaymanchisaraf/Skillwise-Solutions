const express = require('express');
const cors = require('cors');
const path = require('path');
const productRoutes = require('./routes/products');
const { initializeDatabase } = require('./database/init');

const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors());
app.use(express.json());
app.use(express.static('uploads'));


initializeDatabase();


app.use('/api/products', productRoutes);


app.get('/', (req, res) => {
  res.json({ message: 'Product Inventory Management System API' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});