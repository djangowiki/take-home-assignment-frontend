import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import App from './App';
import './index.css';

/**
 * Application entry point.
 *
 * Provider hierarchy (outermost → innermost):
 *  1. React.StrictMode  — enables extra development-time checks.
 *  2. BrowserRouter     — provides client-side routing via react-router-dom.
 *  3. CartProvider      — provides global cart state via React Context.
 *  4. App               — the root component that renders routes & layout.
 *
 * Pattern: We place CartProvider inside BrowserRouter so that any context
 * consumer (e.g. the Cart page) can also access routing hooks, and vice
 * versa. CartProvider wraps the entire App so that every page — including
 * ProductDetail's "Add to cart" button — can access the cart.
 */
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <CartProvider>
        <App />
      </CartProvider>
    </BrowserRouter>
  </React.StrictMode>
);
