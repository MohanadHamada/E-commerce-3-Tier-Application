import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getProduct, deleteProduct, getImageUrl } from '../services/api';

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const data = await getProduct(id);
      setProduct(data);
      setError(null);
    } catch (err) {
      setError('Failed to load product details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteProduct(id);
        navigate('/');
      } catch (err) {
        alert('Failed to delete product. Please try again.');
        console.error(err);
      }
    }
  };

  if (loading) {
    return <div className="loading">Loading product details...</div>;
  }

  if (error || !product) {
    return <div className="error-message">{error || 'Product not found'}</div>;
  }

  return (
    <div className="product-detail">
      <Link to="/" className="btn btn-secondary">← Back to Products</Link>
      
      <div className="product-detail-content">
        <div>
          <img
            src={getImageUrl(product.image_url) || 'https://via.placeholder.com/400x400?text=No+Image'}
            alt={product.name}
            className="product-detail-image"
          />
        </div>
        
        <div className="product-detail-info">
          <h2>{product.name}</h2>
          <p className="product-detail-price">${parseFloat(product.price).toFixed(2)}</p>
          <p className="product-detail-description">{product.description}</p>
          
          <div style={{ marginTop: '24px' }}>
            <Link to={`/edit-product/${product.id}`} className="btn btn-primary">
              Edit Product
            </Link>
            <button onClick={handleDelete} className="btn btn-danger">
              Delete Product
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;
