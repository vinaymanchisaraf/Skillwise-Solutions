import React, { useState, useEffect } from 'react';
import { productAPI } from '../services/api';

const HistoryPanel = ({ product, onClose }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await productAPI.getHistory(product.id);
        
        // Handle both response formats
        let historyData = [];
        if (response.data) {
          // New format: { history: [], pagination: {} }
          historyData = response.data.history || response.data;
        } else {
          // Old format: direct array
          historyData = response.data || [];
        }
        
        // Ensure it's an array
        setHistory(Array.isArray(historyData) ? historyData : []);
      } catch (error) {
        console.error('Error fetching history:', error);
        setError('Error loading inventory history');
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };

    if (product && product.id) {
      fetchHistory();
    } else {
      setHistory([]);
      setLoading(false);
    }
  }, [product]);

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleString();
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getStockChange = (oldStock, newStock) => {
    const change = newStock - oldStock;
    if (change > 0) {
      return { text: `+${change}`, className: 'stock-increase' };
    } else if (change < 0) {
      return { text: `${change}`, className: 'stock-decrease' };
    } else {
      return { text: 'No change', className: 'stock-no-change' };
    }
  };

  return (
    <div className="history-panel">
      <div className="panel-header">
        <div>
          <h3>Inventory History</h3>
          <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
            {product?.name} - Current Stock: {product?.stock || 0}
          </p>
        </div>
        <button onClick={onClose} className="btn btn-secondary btn-sm">
          Close
        </button>
      </div>

      <div className="panel-content">
        {loading ? (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '200px',
            color: '#666'
          }}>
            Loading history...
          </div>
        ) : error ? (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '200px',
            color: '#dc3545',
            textAlign: 'center'
          }}>
            <div>
              <p>{error}</p>
              <button 
                onClick={() => window.location.reload()} 
                className="btn btn-primary btn-sm"
                style={{ marginTop: '1rem' }}
              >
                Retry
              </button>
            </div>
          </div>
        ) : !Array.isArray(history) || history.length === 0 ? (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '200px',
            color: '#666',
            textAlign: 'center'
          }}>
            <div>
              <p>No inventory history found for this product.</p>
              <p style={{ fontSize: '0.9rem' }}>
                History will appear here when stock levels are updated.
              </p>
            </div>
          </div>
        ) : (
          <table className="history-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Old Stock</th>
                <th>New Stock</th>
                <th>Change</th>
                <th>Changed By</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {history.map((record) => {
                if (!record) return null; // Skip null records
                
                const change = getStockChange(record.oldStock, record.newStock);
                return (
                  <tr key={record.id || record.timestamp}>
                    <td>{formatDate(record.timestamp)}</td>
                    <td>{record.oldStock}</td>
                    <td>
                      <strong>{record.newStock}</strong>
                    </td>
                    <td>
                      <span className={`stock-change ${change.className}`}>
                        {change.text}
                      </span>
                    </td>
                    <td>
                      <span style={{ 
                        backgroundColor: '#e9ecef',
                        padding: '0.25rem 0.5rem',
                        borderRadius: '4px',
                        fontSize: '0.8rem',
                        color: '#495057'
                      }}>
                        {record.changedBy || 'System'}
                      </span>
                    </td>
                    <td>
                      <span style={{ 
                        fontSize: '0.8rem',
                        color: '#6c757d'
                      }}>
                        {record.changeType || 'UPDATE'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <style jsx>{`
        .history-panel {
          position: fixed;
          top: 0;
          right: 0;
          width: 700px;
          height: 100vh;
          background: white;
          box-shadow: -2px 0 8px rgba(0,0,0,0.1);
          z-index: 1000;
          display: flex;
          flex-direction: column;
        }

        .panel-header {
          padding: 1rem;
          border-bottom: 1px solid #e0e0e0;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          background: #f8f9fa;
        }

        .panel-header h3 {
          margin: 0 0 0.25rem 0;
          color: #333;
        }

        .panel-content {
          flex: 1;
          overflow-y: auto;
          padding: 0;
        }

        .history-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.9rem;
        }

        .history-table th {
          position: sticky;
          top: 0;
          background: #f8f9fa;
          font-weight: 600;
          color: #333;
          z-index: 10;
        }

        .history-table th,
        .history-table td {
          padding: 0.75rem 1rem;
          text-align: left;
          border-bottom: 1px solid #e0e0e0;
        }

        .history-table tbody tr:hover {
          background-color: #f8f9fa;
        }

        .stock-change {
          padding: 0.25rem 0.5rem;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .stock-increase {
          background-color: #d4edda;
          color: #155724;
        }

        .stock-decrease {
          background-color: #f8d7da;
          color: #721c24;
        }

        .stock-no-change {
          background-color: #e2e3e5;
          color: #383d41;
        }

        /* Responsive design */
        @media (max-width: 768px) {
          .history-panel {
            width: 100%;
          }
          
          .history-table {
            font-size: 0.8rem;
          }
          
          .history-table th,
          .history-table td {
            padding: 0.5rem;
          }
        }

        /* Scrollbar styling */
        .panel-content::-webkit-scrollbar {
          width: 6px;
        }

        .panel-content::-webkit-scrollbar-track {
          background: #f1f1f1;
        }

        .panel-content::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 3px;
        }

        .panel-content::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }
      `}</style>
    </div>
  );
};

export default HistoryPanel;