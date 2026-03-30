import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Product, Category } from '../types';

/* ────────────────────────────────────────────────────────────────────────────
 * ProductList — Assessment Task (Frontend 1) + Nice-to-have (Task 6)
 *
 * Responsibilities:
 *  1. Fetch all products from GET /api/products on mount.
 *  2. Show a loading spinner/message while the request is in-flight.
 *  3. Show a descriptive error message if the request fails.
 *  4. Render each product as a card with name, price, stock badge, and a
 *     link to the product detail page.
 *  5. (Nice-to-have) Allow filtering by category and sorting by price/name.
 *
 * Pattern: We use two separate useEffect calls — one for products and one
 * for categories — so they fire in parallel. The derived/filtered list is
 * computed via useMemo to avoid recalculating on every render.
 * ──────────────────────────────────────────────────────────────────────────── */
export default function ProductList() {
  /*  State: products  */
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  /*  State: categories (for the filter dropdown)  */
  const [categories, setCategories] = useState<Category[]>([]);

  /*  State: filter & sort controls  */
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name-asc');

  /*  Fetch products on mount  */
  useEffect(() => {
    let cancelled = false; /* prevent state updates if the component unmounts */

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await api.getProducts();

        /* Only update state if the component is still mounted */
        if (!cancelled) {
          setProducts(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to fetch products');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    /* Cleanup: if the component unmounts before the fetch resolves, set the
       cancelled flag so we don't call setState on an unmounted component. */
    return () => {
      cancelled = true;
    };
  }, []);

  /*  Fetch categories on mount (for the filter dropdown)  */
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await api.getCategories();
        setCategories(data);
      } catch {
        /* Categories are optional UI — swallow errors silently */
      }
    };

    fetchCategories();
  }, []);

  /*  Derived: filtered + sorted product list  */
  const displayedProducts = useMemo(() => {
    /* Step 1: Filter by category if one is selected */
    let result = selectedCategory === 'all'
      ? products
      : products.filter((p) => p.categoryId === selectedCategory);

    /* Step 2: Sort based on the selected sort option */
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return result;
  }, [products, selectedCategory, sortBy]);

  /*  Render: loading state  */
  if (loading) {
    return (
      <div style={centeredStyle}>
        <p style={loadingTextStyle}>Loading products...</p>
      </div>
    );
  }

  /*  Render: error state  */
  if (error) {
    return (
      <div style={centeredStyle}>
        <div style={errorBoxStyle}>
          <strong>Something went wrong</strong>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  /*  Render: product list with filter/sort controls  */
  return (
    <div>
      <h1>Products</h1>

      {/*  Filter & Sort toolbar  */}
      <div style={toolbarStyle}>
        {/* Category filter dropdown */}
        <label style={labelStyle}>
          Category:
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={selectStyle}
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>

        {/* Sort dropdown */}
        <label style={labelStyle}>
          Sort by:
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={selectStyle}
          >
            <option value="name-asc">Name (A → Z)</option>
            <option value="name-desc">Name (Z → A)</option>
            <option value="price-asc">Price (Low → High)</option>
            <option value="price-desc">Price (High → Low)</option>
          </select>
        </label>
      </div>

      {/*  Results count  */}
      <p style={resultsCountStyle}>
        Showing {displayedProducts.length} of {products.length} products
      </p>

      {/*  Product grid  */}
      {displayedProducts.length === 0 ? (
        <p>No products match the current filter.</p>
      ) : (
        <div style={gridStyle}>
          {displayedProducts.map((product) => (
            <Link
              key={product.id}
              to={`/products/${product.id}`}
              style={cardLinkStyle}
            >
              <div style={cardStyle}>
                {/* Product name */}
                <h3 style={cardTitleStyle}>{product.name}</h3>

                {/* Price */}
                <p style={priceStyle}>
                  ${product.price.toFixed(2)} {product.currency}
                </p>

                {/* Stock badge */}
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
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* Styles */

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

const toolbarStyle: React.CSSProperties = {
  display: 'flex',
  gap: '1.5rem',
  flexWrap: 'wrap',
  marginBottom: '1rem',
  alignItems: 'center',
};

const labelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  fontSize: '0.95rem',
  fontWeight: 500,
};

const selectStyle: React.CSSProperties = {
  padding: '0.4rem 0.6rem',
  borderRadius: 6,
  border: '1px solid #ccc',
  fontSize: '0.95rem',
  background: '#fff',
};

const resultsCountStyle: React.CSSProperties = {
  color: '#666',
  fontSize: '0.9rem',
  marginBottom: '1rem',
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
  gap: '1.25rem',
};

const cardLinkStyle: React.CSSProperties = {
  textDecoration: 'none',
  color: 'inherit',
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 10,
  padding: '1.25rem',
  border: '1px solid #e5e7eb',
  transition: 'box-shadow 0.2s ease',
  cursor: 'pointer',
};

const cardTitleStyle: React.CSSProperties = {
  margin: '0 0 0.5rem',
  fontSize: '1.05rem',
};

const priceStyle: React.CSSProperties = {
  fontWeight: 600,
  fontSize: '1.1rem',
  color: '#1e3a5f',
  margin: '0.25rem 0 0.75rem',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '0.2rem 0.6rem',
  borderRadius: 12,
  fontSize: '0.8rem',
  fontWeight: 600,
};
