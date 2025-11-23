import React from 'react';

const SearchFilter = ({ filters, onFiltersChange }) => {
  const categories = ['all', 'Electronics', 'Stationery', 'Furniture', 'Clothing', 'Food'];

  const handleSearchChange = (e) => {
    onFiltersChange(prev => ({ ...prev, search: e.target.value }));
  };

  const handleCategoryChange = (e) => {
    onFiltersChange(prev => ({ ...prev, category: e.target.value }));
  };

  return (
    <div className="search-filter">
      <input
        type="text"
        placeholder="Search products..."
        value={filters.search}
        onChange={handleSearchChange}
        className="search-box"
      />
      
      <select
        value={filters.category}
        onChange={handleCategoryChange}
        className="category-filter"
      >
        {categories.map(category => (
          <option key={category} value={category}>
            {category === 'all' ? 'All Categories' : category}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SearchFilter;