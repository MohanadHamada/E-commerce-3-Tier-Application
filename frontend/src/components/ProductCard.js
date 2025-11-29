import React from 'react';
import { useNavigate } from 'react-router-dom';
import { getImageUrl } from '../services/api';

function ProductCard({ product }) {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/product/${product.id}`);
  };

  return (
    <div className="product-card" onClick={handleClick}>
      <img
        src={getImageUrl(product.image_url) || 'https://via.placeholder.com/280x200?text=No+Image'}
        alt={product.name}
        className="product-image"
      />
      <div className="product-info">
        <h3 className="product-name">{product.name}</h3>
        <p className="product-price">${parseFloat(product.price).toFixed(2)}</p>
        <p className="product-description">{product.description}</p>
      </div>
    </div>
  );
}

export default ProductCard;
