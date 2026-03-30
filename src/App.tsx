import { Routes, Route, Link } from 'react-router-dom';
import { useCart } from './context/CartContext';
import ProductList from './pages/ProductList';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Home from './pages/Home';

/**
 * App — root layout component.
 *
 * Renders a persistent header with navigation links and a <main> area
 * where react-router swaps pages based on the current URL.
 *
 * The cart badge in the header reads `totalItems` from CartContext so
 * users always see how many items are in their cart across all pages.
 */
export default function App() {
  /* Read the total item count from the global cart context */
  const { totalItems } = useCart();

  return (
    <>
      <header style={headerStyle}>
        <Link to="/" style={logoStyle}>DecryptCode Shop</Link>
        <nav style={navStyle}>
          <Link to="/" style={navLinkStyle}>Home</Link>
          <Link to="/products" style={navLinkStyle}>Products</Link>
          <Link to="/cart" style={navLinkStyle}>
            Cart
            {/* Show a count badge when the cart is not empty */}
            {totalItems > 0 && (
              <span style={cartBadgeStyle}>{totalItems}</span>
            )}
          </Link>
        </nav>
      </header>
      <main style={mainStyle}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
        </Routes>
      </main>
    </>
  );
}

/* Styles */

const headerStyle: React.CSSProperties = {
  padding: '1rem 2rem',
  background: '#1e3a5f',
  color: '#fff',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

const logoStyle: React.CSSProperties = { color: '#fff', fontWeight: 'bold', fontSize: '1.25rem' };
const navStyle: React.CSSProperties = { display: 'flex', gap: '1.5rem', alignItems: 'center' };
const navLinkStyle: React.CSSProperties = { color: '#fff', position: 'relative' };
const mainStyle: React.CSSProperties = { padding: '2rem', maxWidth: 1200, margin: '0 auto' };

/** Small circular badge that appears next to the "Cart" link */
const cartBadgeStyle: React.CSSProperties = {
  marginLeft: 6,
  background: '#ef4444',
  color: '#fff',
  fontSize: '0.7rem',
  fontWeight: 700,
  borderRadius: '50%',
  padding: '2px 6px',
  verticalAlign: 'top',
};
