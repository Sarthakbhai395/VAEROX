import React from 'react';
import { Link } from 'react-router-dom';

export const CategoryNav = () => {
  const categories = [
    { id: 1, name: 'Electronics' },
    { id: 2, name: 'TVs & Appliances' },
    { id: 3, name: 'Men' },
    { id: 4, name: 'Women' },
    { id: 5, name: 'Baby & Kids' },
    { id: 6, name: 'Home & Furniture' },
    { id: 7, name: 'Sports, Books & More' },
    { id: 8, name: 'Flights' },
    { id: 9, name: 'Offer Zone' },
  ];

  return (
    <nav className="bg-gradient-to-r from-blue-50 to-purple-50 shadow-sm border-t border-b border-gray-200">
      <div className="container mx-auto px-4">
        <div className="flex overflow-x-auto py-4 space-x-8 hide-scrollbar">
          {categories.map((category) => (
            <Link 
              key={category.id} 
              to={`/products?category=${category.name.toLowerCase()}`}
              className="flex flex-col items-center flex-shrink-0 text-gray-700 hover:text-blue-600 group"
            >
              <span className="text-sm whitespace-nowrap font-medium group-hover:text-blue-600">{category.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};
