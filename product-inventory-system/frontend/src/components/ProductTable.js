import React, { useState } from 'react';

const ProductTable = ({ products, onUpdateProduct, onDeleteProduct, onProductClick }) => {
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const startEditing = (product) => {
    setEditingId(product.id);
    setEditForm({ ...product });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEditing = async () => {
    const success = await onUpdateProduct(editingId, editForm);
    if (success) {
      setEditingId(null);
      setEditForm({});
    }
  };

  const handleInputChange = (field, value) => {
    setEditForm(prev => ({
      ...prev,
      [field]: value,
      
      ...(field === 'stock' && {
        status: parseInt(value) > 0 ? 'In Stock' : 'Out of Stock'
      })
    }));
  };

  return (
    <div className="product-table">
      <table className="table">
        <thead>
          <tr>
            <th>Image</th>
            <th>Name</th>
            <th>Unit</th>
            <th>Category</th>
            <th>Brand</th>
            <th>Stock</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map(product => (
            <tr key={product.id} onClick={() => onProductClick(product)}>
              {/* Image */}
              <td>
                {product.image ? (
                  <img 
                    src={product.image} 
                    alt={product.name}
                    style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ 
                    width: '50px', 
                    height: '50px', 
                    backgroundColor: '#f0f0f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.8rem',
                    color: '#666'
                  }}>
                    No Image
                  </div>
                )}
              </td>

              {/* Name */}
              <td>
                {editingId === product.id ? (
                  <input
                    type="text"
                    value={editForm.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="editable-input"
                  />
                ) : (
                  product.name
                )}
              </td>

              {/* Unit */}
              <td>
                {editingId === product.id ? (
                  <input
                    type="text"
                    value={editForm.unit || ''}
                    onChange={(e) => handleInputChange('unit', e.target.value)}
                    className="editable-input"
                  />
                ) : (
                  product.unit
                )}
              </td>

              {/* Category */}
              <td>
                {editingId === product.id ? (
                  <input
                    type="text"
                    value={editForm.category || ''}
                    onChange={(e) => handleInputChange('category', e.target.value)}
                    className="editable-input"
                  />
                ) : (
                  product.category
                )}
              </td>

              {/* Brand */}
              <td>
                {editingId === product.id ? (
                  <input
                    type="text"
                    value={editForm.brand || ''}
                    onChange={(e) => handleInputChange('brand', e.target.value)}
                    className="editable-input"
                  />
                ) : (
                  product.brand
                )}
              </td>

              {/* Stock */}
              <td>
                {editingId === product.id ? (
                  <input
                    type="number"
                    value={editForm.stock || 0}
                    onChange={(e) => handleInputChange('stock', parseInt(e.target.value))}
                    className="editable-input"
                    min="0"
                  />
                ) : (
                  product.stock
                )}
              </td>

              {/* Status */}
              <td>
                <span className={`status-${product.status.toLowerCase().replace(' ', '-')}`}>
                  {product.status}
                </span>
              </td>

              {/* Actions */}
              <td>
                {editingId === product.id ? (
                  <div className="actions">
                    <button 
                      onClick={(e) => { e.stopPropagation(); saveEditing(); }}
                      className="btn btn-success btn-sm"
                    >
                      Save
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); cancelEditing(); }}
                      className="btn btn-secondary btn-sm"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="actions">
                    <button 
                      onClick={(e) => { e.stopPropagation(); startEditing(product); }}
                      className="btn btn-primary btn-sm"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDeleteProduct(product.id); }}
                      className="btn btn-danger btn-sm"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {products.length === 0 && (
        <div style={{ 
          padding: '2rem', 
          textAlign: 'center', 
          color: '#666' 
        }}>
          No products found. Try adjusting your search filters.
        </div>
      )}
    </div>
  );
};

export default ProductTable;