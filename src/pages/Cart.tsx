import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useCart } from '../context/CartContext';
import type { Product } from '../types';

/* ────────────────────────────────────────────────────────────────────────────
 * Cart — Assessment Task (Frontend 3) + Nice-to-have (Task 7)
 *
 * Responsibilities:
 *  1. Read cart items from CartContext (global state).
 *  2. Resolve product details (name, price) for each cart item by fetching
 *     the full product list once, then looking up each item locally.
 *  3. Display line items: product name, quantity (editable), unit price,
 *     and computed line total.
 *  4. Show the cart total (sum of all line totals).
 *  5. Allow removing items and changing quantities.
 *  6. (Nice-to-have) "Place Order" button that POSTs to /api/orders and
 *     displays success/error feedback.
 *
 * Pattern: We fetch all products once (GET /api/products) and build a Map
 * keyed by product id for O(1) lookups. This avoids N+1 requests when the
 * cart has many items. The derived cart data (enriched items, totals) is
 * computed via useMemo so it only recalculates when dependencies change.
 * ──────────────────────────────────────────────────────────────────────────── */
export default function Cart() {
  /* ── Cart context ────────────────────────────────────────────────────── */
  const { items, removeItem, updateQuantity, clearCart } = useCart();

  /* ── State: product catalog (fetched once to resolve cart items) ──────── */
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  /* State: order placement (Nice-to-have Task 7)  */
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [orderLoading, setOrderLoading] = useState<boolean>(false);
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  /* Fetch all products on mount so we can resolve names/prices */
  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await api.getProducts();

        if (!cancelled) {
          setProducts(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Failed to load product data'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  /*  Derived: Map of productId → Product for quick lookups  */
  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  /*  Derived: enriched cart items with resolved product details  */
  const enrichedItems = useMemo(() => {
    return items.map((item) => {
      const product = productMap.get(item.productId);
      return {
        ...item,
        name: product?.name ?? 'Unknown product',
        unitPrice: product?.price ?? 0,
        currency: product?.currency ?? 'USD',
        lineTotal: (product?.price ?? 0) * item.quantity,
      };
    });
  }, [items, productMap]);

  /*  Derived: grand total of all line items  */
  const cartTotal = useMemo(() => {
    return enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  }, [enrichedItems]);

  /*  Handler: place order (Nice-to-have Task 7)  */
  const handlePlaceOrder = async () => {
    /* Reset previous messages */
    setOrderSuccess(null);
    setOrderError(null);
    setOrderLoading(true);

    try {
      /* Build the order payload matching the API spec */
      const payload = {
        customerEmail: customerEmail.trim() || undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      };

      const order = await api.createOrder(payload);

      /* Order succeeded — show confirmation and clear the cart */
      setOrderSuccess(
        `Order placed successfully! Order ID: ${order.id} — Total: $${order.totalAmount.toFixed(2)}`
      );
      clearCart();
    } catch (err) {
      setOrderError(
        err instanceof Error ? err.message : 'Failed to place order'
      );
    } finally {
      setOrderLoading(false);
    }
  };

  /* Render: loading state */
  if (loading) {
    return (
      <div style={centeredStyle}>
        <p style={loadingTextStyle}>Loading cart...</p>
      </div>
    );
  }

  /*  Render: error fetching product data  */
  if (error) {
    return (
      <div style={centeredStyle}>
        <div style={errorBoxStyle}>
          <strong>Could not load cart data</strong>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  /*  Render: empty cart  */
  if (items.length === 0 && !orderSuccess) {
    return (
      <div>
        <h1>Your Cart</h1>
        <div style={emptyCartStyle}>
          <p>Your cart is empty.</p>
          <Link to="/products">Browse products →</Link>
        </div>
      </div>
    );
  }

  /*  Render: cart with line items  */
  return (
    <div>
      <h1>Your Cart</h1>

      {/*  Order success message  */}
      {orderSuccess && (
        <div style={successBoxStyle}>
          <strong>{orderSuccess}</strong>
          <p>
            <Link to="/products">Continue shopping →</Link>
          </p>
        </div>
      )}

      {/*  Order error message  */}
      {orderError && (
        <div style={errorBoxStyle}>
          <strong>Order failed</strong>
          <p>{orderError}</p>
        </div>
      )}

      {/*  Line items table  */}
      {items.length > 0 && (
        <>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Product</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Quantity</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Unit Price</th>
                <th style={{ ...thStyle, textAlign: 'right' }}>Line Total</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {enrichedItems.map((item) => (
                <tr key={item.productId}>
                  {/* Product name — links to the product detail page */}
                  <td style={tdStyle}>
                    <Link to={`/products/${item.productId}`}>
                      {item.name}
                    </Link>
                  </td>

                  {/* Quantity controls: decrement / value / increment */}
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <div style={qtyControlsStyle}>
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity - 1)
                        }
                        style={qtyBtnStyle}
                        title="Decrease quantity"
                      >
                        −
                      </button>
                      <span style={qtyValueStyle}>{item.quantity}</span>
                      <button
                        onClick={() =>
                          updateQuantity(item.productId, item.quantity + 1)
                        }
                        style={qtyBtnStyle}
                        title="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </td>

                  {/* Unit price */}
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    ${item.unitPrice.toFixed(2)}
                  </td>

                  {/* Line total = unitPrice × quantity */}
                  <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600 }}>
                    ${item.lineTotal.toFixed(2)}
                  </td>

                  {/* Remove button */}
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <button
                      onClick={() => removeItem(item.productId)}
                      style={removeBtnStyle}
                      title="Remove from cart"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Cart total row */}
            <tfoot>
              <tr>
                <td
                  colSpan={3}
                  style={{ ...tdStyle, textAlign: 'right', fontWeight: 700 }}
                >
                  Cart Total:
                </td>
                <td
                  style={{
                    ...tdStyle,
                    textAlign: 'right',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    color: '#1e3a5f',
                  }}
                >
                  ${cartTotal.toFixed(2)}
                </td>
                <td style={tdStyle} />
              </tr>
            </tfoot>
          </table>

          {/*  Place Order section (Nice-to-have Task 7)  */}
          <div style={orderSectionStyle}>
            <h2 style={{ margin: '0 0 0.75rem' }}>Place Order</h2>

            {/* Optional customer email */}
            <label style={emailLabelStyle}>
              Email (optional):
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                style={emailInputStyle}
              />
            </label>

            {/* Submit button */}
            <button
              onClick={handlePlaceOrder}
              disabled={orderLoading || items.length === 0}
              style={{
                ...placeOrderBtnStyle,
                opacity: orderLoading ? 0.6 : 1,
                cursor: orderLoading ? 'wait' : 'pointer',
              }}
            >
              {orderLoading ? 'Placing order...' : 'Place Order'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/*  Styles  */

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
  padding: '1.25rem 1.5rem',
  color: '#991b1b',
  marginBottom: '1rem',
};

const successBoxStyle: React.CSSProperties = {
  background: '#dcfce7',
  border: '1px solid #86efac',
  borderRadius: 8,
  padding: '1.25rem 1.5rem',
  color: '#166534',
  marginBottom: '1rem',
};

const emptyCartStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 10,
  padding: '2rem',
  border: '1px solid #e5e7eb',
  textAlign: 'center',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  background: '#fff',
  borderRadius: 10,
  overflow: 'hidden',
  border: '1px solid #e5e7eb',
};

const thStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  borderBottom: '2px solid #e5e7eb',
  textAlign: 'left',
  fontSize: '0.9rem',
  color: '#6b7280',
  fontWeight: 600,
};

const tdStyle: React.CSSProperties = {
  padding: '0.75rem 1rem',
  borderBottom: '1px solid #f3f4f6',
};

const qtyControlsStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.4rem',
};

const qtyBtnStyle: React.CSSProperties = {
  width: 28,
  height: 28,
  border: '1px solid #d1d5db',
  borderRadius: 6,
  background: '#fff',
  cursor: 'pointer',
  fontSize: '1rem',
  lineHeight: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const qtyValueStyle: React.CSSProperties = {
  minWidth: 24,
  textAlign: 'center',
  fontWeight: 600,
};

const removeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#dc2626',
  cursor: 'pointer',
  fontSize: '0.85rem',
  fontWeight: 500,
  padding: '0.25rem 0.5rem',
};

const orderSectionStyle: React.CSSProperties = {
  marginTop: '1.5rem',
  background: '#fff',
  borderRadius: 10,
  padding: '1.5rem',
  border: '1px solid #e5e7eb',
  maxWidth: 420,
};

const emailLabelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.35rem',
  fontSize: '0.95rem',
  fontWeight: 500,
  marginBottom: '1rem',
};

const emailInputStyle: React.CSSProperties = {
  padding: '0.5rem 0.7rem',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  fontSize: '0.95rem',
};

const placeOrderBtnStyle: React.CSSProperties = {
  padding: '0.7rem 2rem',
  border: 'none',
  borderRadius: 8,
  background: '#1e3a5f',
  color: '#fff',
  fontSize: '1rem',
  fontWeight: 600,
};
