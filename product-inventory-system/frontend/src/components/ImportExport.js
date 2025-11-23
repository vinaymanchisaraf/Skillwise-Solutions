import React, { useRef } from 'react';
import { productAPI } from '../services/api';

const ImportExport = ({ onImportSuccess }) => {
  const fileInputRef = useRef(null);

  const handleImport = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('csvFile', file);

    try {
      const response = await productAPI.import(formData);
      const result = response.data;
      
      alert(`Import completed!\nAdded: ${result.added}\nSkipped: ${result.skipped}`);
      
      if (result.duplicates.length > 0) {
        console.log('Duplicates:', result.duplicates);
      }
      
      onImportSuccess();
    } catch (error) {
      console.error('Import error:', error);
      alert('Error importing CSV file');
    }

   
    event.target.value = '';
  };

  const handleExport = async () => {
    try {
      const response = await productAPI.export();
      
     
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'products-export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Error exporting CSV file');
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="import-export">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImport}
        accept=".csv"
        style={{ display: 'none' }}
      />
      <button
        onClick={triggerFileInput}
        className="btn btn-success"
      >
        Import CSV
      </button>
      <button
        onClick={handleExport}
        className="btn btn-primary"
      >
        Export CSV
      </button>
    </div>
  );
};

export default ImportExport;