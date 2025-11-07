import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Products from './components/Products';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Receipt from './components/Receipt';

const API_BASE_URL = 'http://localhost:5000/api';

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProducts();
    fetchCart();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/products`);
      console.log('Products fetched:', response.data);
      setProducts(response.data);
      setLoading(false);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Failed to load products';
      setError(`Failed to load products: ${errorMsg}. Make sure the server is running on port 5000.`);
      setLoading(false);
      console.error('Error fetching products:', err);
    }
  };

  const fetchCart = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cart`);
      console.log('Cart fetched:', response.data);
      setCart(response.data);
    } catch (err) {
      console.error('Error fetching cart:', err);
      // Set empty cart on error to prevent UI issues
      setCart({ items: [], total: 0 });
    }
  };

  const addToCart = async (productId, qty = 1) => {
    try {
      console.log('Adding to cart:', { productId, qty });
      const response = await axios.post(`${API_BASE_URL}/cart`, { productId, qty });
      console.log('Add to cart response:', response.data);
      await fetchCart();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Failed to add item to cart';
      setError(`Failed to add item to cart: ${errorMsg}`);
      console.error('Error adding to cart:', err);
    }
  };

  const removeFromCart = async (id) => {
    try {
      console.log('Removing from cart:', id);
      await axios.delete(`${API_BASE_URL}/cart/${id}`);
      await fetchCart();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Failed to remove item from cart';
      setError(`Failed to remove item: ${errorMsg}`);
      console.error('Error removing from cart:', err);
    }
  };

  const updateCartItem = async (id, quantity) => {
    try {
      console.log('Updating cart item:', { id, quantity });
      await axios.put(`${API_BASE_URL}/cart/${id}`, { quantity });
      await fetchCart();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Failed to update cart item';
      setError(`Failed to update cart item: ${errorMsg}`);
      console.error('Error updating cart:', err);
    }
  };

  const handleCheckout = async (customerData) => {
    try {
      console.log('Processing checkout:', customerData);
      const response = await axios.post(`${API_BASE_URL}/checkout`, {
        ...customerData,
        cartItems: cart.items
      });
      console.log('Checkout response:', response.data);
      setReceipt(response.data);
      setShowCheckout(false);
      setShowCart(false);
      await fetchCart();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Checkout failed. Please try again.';
      setError(`Checkout failed: ${errorMsg}`);
      console.error('Error during checkout:', err);
    }
  };

  const closeReceipt = () => {
    setReceipt(null);
  };

  const cartItemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="App">
      <header className="app-header">
        <h1>Vibe Commerce</h1>
        <button 
          className="cart-button" 
          onClick={() => setShowCart(!showCart)}
        >
          🛒 Cart ({cartItemCount})
        </button>
      </header>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {receipt && (
        <Receipt receipt={receipt} onClose={closeReceipt} />
      )}

      {showCart && (
        <Cart
          cart={cart}
          onClose={() => setShowCart(false)}
          onRemove={removeFromCart}
          onUpdate={updateCartItem}
          onCheckout={() => {
            setShowCart(false);
            setShowCheckout(true);
          }}
        />
      )}

      {showCheckout && !receipt && (
        <Checkout
          cart={cart}
          onClose={() => setShowCheckout(false)}
          onSubmit={handleCheckout}
        />
      )}

      <main className="main-content">
        {loading ? (
          <div className="loading">Loading products...</div>
        ) : (
          <Products products={products} onAddToCart={addToCart} />
        )}
      </main>
    </div>
  );
}

export default App;

