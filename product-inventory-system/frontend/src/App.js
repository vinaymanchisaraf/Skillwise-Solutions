import React, { useState, useEffect } from 'react';
import ProductTable from './components/ProductTable';
import SearchFilter from './components/SearchFilter';
import ImportExport from './components/ImportExport';
import HistoryPanel from './components/HistoryPanel';
import { productAPI } from './services/api';
import './App.css';

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    category: 'all'
  });

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await productAPI.getAll(filters);
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
      alert('Error fetching products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [filters]);

  const handleUpdateProduct = async (productId, updatedData) => {
    try {
      const response = await productAPI.update(productId, updatedData);
      setProducts(prev => prev.map(p => p.id === productId ? response.data : p));
      return true;
    } catch (error) {
      console.error('Error updating product:', error);
      alert(error.response?.data?.error || 'Error updating product');
      return false;
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await productAPI.delete(productId);
        setProducts(prev => prev.filter(p => p.id !== productId));
        alert('Product deleted successfully');
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error deleting product');
      }
    }
  };

  const handleProductClick = async (product) => {
    setSelectedProduct(product);
    setShowHistory(true);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Product Inventory Management System</h1>
        <div className="header-controls">
          <SearchFilter 
            filters={filters}
            onFiltersChange={setFilters}
          />
          <ImportExport 
            onImportSuccess={fetchProducts}
          />
        </div>
      </header>

      <main className="app-main">
        {loading ? (
          <div className="loading">Loading products...</div>
        ) : (
          <ProductTable
            products={products}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onProductClick={handleProductClick}
          />
        )}
      </main>

      {showHistory && selectedProduct && (
        <>
          <div 
            className="panel-overlay" 
            onClick={() => setShowHistory(false)}
          />
          <HistoryPanel
            product={selectedProduct}
            onClose={() => setShowHistory(false)}
          />
        </>
      )}
    </div>
  );
}

export default App;