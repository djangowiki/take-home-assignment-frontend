import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import type { Product } from '../types';

/* ────────────────────────────────────────────────────────────────────────────
 * ProductDetail — Assessment Task (Frontend 2)
 *
 * Responsibilities:
 *  1. Extract the product `id` from the URL via useParams.
 *  2. Fetch the single product from GET /api/products/:id on mount.
 *  3. Show a loading message while the request is in-flight.
 *  4. Show a descriptive error when the request fails (including 404).
 *  5. Display all product details: name, description, price, stock status,
 *     category, tags, and timestamps.
 *  6. Provide an "Add to cart" button that integrates with CartContext.
 *
 * Pattern: Single useEffect keyed on [id]. If the id changes (e.g. user
 * navigates from one product to another) the effect re-runs. A cancelled
 * flag prevents state updates after unmount (race condition guard).
 * ──────────────────────────────────────────────────────────────────────────── */
export default function ProductDetail() {
  /*  Route param  */
  const { id } = useParams<{ id: string }>();

  /*  Cart context — for the "Add to cart" button  */
  const { addItem } = useCart();

  /*  Local state  */
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  /** Track whether the user just added this item so we can show feedback */
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);

  /*  Fetch product when `id` changes  */
  useEffect(() => {
    /*  Guard: if id is somehow undefined (shouldn't happen with routing)  */
    if (!id) return;

    let cancelled = false;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError(null);
        setProduct(null);

        const data = await api.getProduct(id);

        if (!cancelled) {
          setProduct(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load product'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  /*  Handler: add product to cart  */
  const handleAddToCart = () => {
    if (!product) return;

    addItem(product.id);

    /* Show brief "Added!" feedback, then revert after 1.5 seconds */
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1500);
  };

  /*  Render: loading state  */
  if (loading) {
    return (
      <div style={centeredStyle}>
        <p style={loadingTextStyle}>Loading product details...</p>
      </div>
    );
  }

  /*  Render: error state (covers 404 and network errors)  */
  if (error) {
    return (
      <div style={centeredStyle}>
        <div style={errorBoxStyle}>
          <strong>Could not load product</strong>
          <p>{error}</p>
          <Link to="/products" style={backLinkStyle}>
            ← Back to products
          </Link>
        </div>
      </div>
    );
  }

  /*  Render: product not found (safety fallback)  */
  if (!product) {
    return (
      <div style={centeredStyle}>
        <div style={errorBoxStyle}>
          <strong>Product not found</strong>
          <p>The product you are looking for does not exist.</p>
          <Link to="/products" style={backLinkStyle}>
            ← Back to products
          </Link>
        </div>
      </div>
    );
  }

  /*  Render: product details  */
  return (
    <div>
      {/* Breadcrumb navigation */}
      <Link to="/products" style={backLinkStyle}>
        ← Back to products
      </Link>

      <div style={detailCardStyle}>
        {/* Product name */}
        <h1 style={titleStyle}>{product.name}</h1>

        {/* Price + stock row */}
        <div style={metaRowStyle}>
          <span style={priceStyle}>
            ${product.price.toFixed(2)} {product.currency}
          </span>
          <span
            style={{
              ...badgeStyle,
              background: product.inStock ? '#dcfce7' : '#fee2e2',
              color: product.inStock ? '#166534' : '#991b1b',
            }}
          >
            {product.inStock ? 'In Stock' : 'Out of Stock'}
          </span>
        </div>

        {/* Description */}
        <p style={descriptionStyle}>{product.description}</p>

        {/* Tags */}
        {product.tags.length > 0 && (
          <div style={tagsContainerStyle}>
            {product.tags.map((tag) => (
              <span key={tag} style={tagStyle}>
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Add to cart button */}
        <button
          onClick={handleAddToCart}
          disabled={!product.inStock}
          style={{
            ...addToCartBtnStyle,
            opacity: product.inStock ? 1 : 0.5,
            cursor: product.inStock ? 'pointer' : 'not-allowed',
            background: addedFeedback ? '#16a34a' : '#1e3a5f',
          }}
        >
          {addedFeedback ? 'Added to cart!' : 'Add to Cart'}
        </button>

        {/* Extra info */}
        <div style={extraInfoStyle}>
          <p>
            <strong>Product ID:</strong> {product.id}
          </p>
          <p>
            <strong>Category ID:</strong> {product.categoryId}
          </p>
          <p>
            <strong>Listed:</strong>{' '}
            {new Date(product.createdAt).toLocaleDateString()}
          </p>
          <p>
            <strong>Last updated:</strong>{' '}
            {new Date(product.updatedAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
}

/* 
 * Styles
  */

const centeredStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: '40vh',
};

const loadingTextStyle: React.CSSProperties = {
  fontSize: '1.1rem',
  color: '#555',
};

const errorBoxStyle: React.CSSProperties = {
  background: '#fee2e2',
  border: '1px solid #fca5a5',
  borderRadius: 8,
  padding: '1.5rem 2rem',
  color: '#991b1b',
  maxWidth: 500,
};

const backLinkStyle: React.CSSProperties = {
  display: 'inline-block',
  marginBottom: '1rem',
  fontSize: '0.95rem',
};

const detailCardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 10,
  padding: '2rem',
  border: '1px solid #e5e7eb',
  maxWidth: 720,
};

const titleStyle: React.CSSProperties = {
  margin: '0 0 0.75rem',
};

const metaRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '1rem',
  marginBottom: '1.25rem',
};

const priceStyle: React.CSSProperties = {
  fontWeight: 700,
  fontSize: '1.35rem',
  color: '#1e3a5f',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '0.25rem 0.7rem',
  borderRadius: 12,
  fontSize: '0.85rem',
  fontWeight: 600,
};

const descriptionStyle: React.CSSProperties = {
  lineHeight: 1.7,
  color: '#374151',
  marginBottom: '1.25rem',
};

const tagsContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: '0.5rem',
  marginBottom: '1.5rem',
};

const tagStyle: React.CSSProperties = {
  background: '#e0e7ff',
  color: '#3730a3',
  padding: '0.2rem 0.6rem',
  borderRadius: 8,
  fontSize: '0.8rem',
  fontWeight: 500,
};

const addToCartBtnStyle: React.CSSProperties = {
  padding: '0.7rem 1.8rem',
  border: 'none',
  borderRadius: 8,
  color: '#fff',
  fontSize: '1rem',
  fontWeight: 600,
  transition: 'background 0.2s ease',
  marginBottom: '1.5rem',
};

const extraInfoStyle: React.CSSProperties = {
  borderTop: '1px solid #e5e7eb',
  paddingTop: '1rem',
  fontSize: '0.85rem',
  color: '#6b7280',
};
