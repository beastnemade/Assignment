const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/images', express.static(path.join(__dirname)));

// Database setup
const db = new sqlite3.Database('./ecommerce.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Initialize database tables
function initializeDatabase() {
  // Products table
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    image TEXT NOT NULL
  )`, (err) => {
    if (err) {
      console.error('Error creating products table:', err.message);
    } else {
      seedProducts();
    }
  });

  // Cart table
  db.run(`CREATE TABLE IF NOT EXISTS cart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    productId INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (productId) REFERENCES products(id)
  )`, (err) => {
    if (err) {
      console.error('Error creating cart table:', err.message);
    }
  });
}

// Seed products
function seedProducts() {
  db.get('SELECT COUNT(*) as count FROM products', (err, row) => {
    if (err) {
      console.error('Error checking products:', err.message);
      return;
    }
    
    if (row.count === 0) {
      const products = [
        { name: 'CASE', price: 1299, image: 'case.webp' },
        { name: 'CHARGER', price: 899, image: 'charger.jpeg' },
        { name: 'LAPTOP STAND', price: 2499, image: 'laptop stand.webp' },
        { name: 'SPEAKER', price: 3499, image: 'speaker.webp' },
        { name: 'USB C CABLE', price: 499, image: 'usb c cable.webp' },
        { name: 'WIRELESS HEADPHONES', price: 4499, image: 'wireless headphones.webp' }
      ];

      const stmt = db.prepare('INSERT INTO products (name, price, image) VALUES (?, ?, ?)');
      products.forEach(product => {
        stmt.run(product.name, product.price, product.image);
      });
      stmt.finalize();
      console.log('Products seeded successfully');
    }
  });
}

// API Routes

// GET /api/products
app.get('/api/products', (req, res) => {
  console.log('GET /api/products - Fetching products');
  db.all('SELECT * FROM products', (err, rows) => {
    if (err) {
      console.error('Error fetching products:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    console.log(`Returning ${rows.length} products`);
    res.json(rows);
  });
});

// GET /api/cart
app.get('/api/cart', (req, res) => {
  console.log('GET /api/cart - Fetching cart');
  db.all(`
    SELECT 
      c.id,
      c.productId,
      c.quantity,
      p.name,
      p.price,
      p.image,
      (c.quantity * p.price) as subtotal
    FROM cart c
    JOIN products p ON c.productId = p.id
  `, (err, rows) => {
    if (err) {
      console.error('Error fetching cart:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    
    const total = rows.reduce((sum, item) => sum + item.subtotal, 0);
    console.log(`Cart has ${rows.length} items, total: ${total}`);
    res.json({ items: rows, total: total });
  });
});

// POST /api/cart
app.post('/api/cart', (req, res) => {
  const { productId, qty } = req.body;
  console.log('POST /api/cart - Adding item:', { productId, qty });
  
  if (!productId || !qty) {
    console.error('Missing productId or qty');
    res.status(400).json({ error: 'productId and qty are required' });
    return;
  }

  // Check if item already exists in cart
  db.get('SELECT * FROM cart WHERE productId = ?', [productId], (err, row) => {
    if (err) {
      console.error('Error checking cart:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }

    if (row) {
      // Update quantity
      const newQty = row.quantity + qty;
      console.log(`Updating existing cart item: ${row.id}, new quantity: ${newQty}`);
      db.run('UPDATE cart SET quantity = ? WHERE productId = ?', [newQty, productId], (err) => {
        if (err) {
          console.error('Error updating cart:', err.message);
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ message: 'Cart updated successfully', id: row.id });
      });
    } else {
      // Insert new item
      console.log('Inserting new cart item');
      db.run('INSERT INTO cart (productId, quantity) VALUES (?, ?)', [productId, qty], function(err) {
        if (err) {
          console.error('Error inserting cart item:', err.message);
          res.status(500).json({ error: err.message });
          return;
        }
        console.log('Item added to cart with id:', this.lastID);
        res.json({ message: 'Item added to cart', id: this.lastID });
      });
    }
  });
});

// DELETE /api/cart/:id
app.delete('/api/cart/:id', (req, res) => {
  const { id } = req.params;
  console.log(`DELETE /api/cart/${id} - Removing item`);
  
  db.run('DELETE FROM cart WHERE id = ?', [id], function(err) {
    if (err) {
      console.error('Error deleting cart item:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (this.changes === 0) {
      console.log(`Item ${id} not found in cart`);
      res.status(404).json({ error: 'Item not found in cart' });
      return;
    }
    
    console.log(`Item ${id} removed from cart`);
    res.json({ message: 'Item removed from cart' });
  });
});

// PUT /api/cart/:id (for updating quantity)
app.put('/api/cart/:id', (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;
  console.log(`PUT /api/cart/${id} - Updating quantity to ${quantity}`);
  
  if (!quantity || quantity < 1) {
    console.error('Invalid quantity:', quantity);
    res.status(400).json({ error: 'Valid quantity is required' });
    return;
  }

  db.run('UPDATE cart SET quantity = ? WHERE id = ?', [quantity, id], function(err) {
    if (err) {
      console.error('Error updating cart quantity:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (this.changes === 0) {
      console.log(`Cart item ${id} not found`);
      res.status(404).json({ error: 'Item not found in cart' });
      return;
    }
    
    console.log(`Cart item ${id} quantity updated to ${quantity}`);
    res.json({ message: 'Cart updated successfully' });
  });
});

// POST /api/checkout
app.post('/api/checkout', (req, res) => {
  const { name, email, cartItems } = req.body;
  console.log('POST /api/checkout - Processing checkout:', { name, email, cartItemsCount: cartItems?.length });
  
  if (!name || !email) {
    console.error('Missing name or email');
    res.status(400).json({ error: 'Name and email are required' });
    return;
  }

  // Get cart total
  db.all(`
    SELECT 
      c.id,
      c.productId,
      c.quantity,
      p.name,
      p.price,
      (c.quantity * p.price) as subtotal
    FROM cart c
    JOIN products p ON c.productId = p.id
  `, (err, items) => {
    if (err) {
      console.error('Error fetching cart for checkout:', err.message);
      res.status(500).json({ error: err.message });
      return;
    }

    const total = items.reduce((sum, item) => sum + item.subtotal, 0);
    const timestamp = new Date().toISOString();

    console.log(`Checkout: ${items.length} items, total: ${total}`);

    // Clear cart after checkout
    db.run('DELETE FROM cart', (err) => {
      if (err) {
        console.error('Error clearing cart:', err.message);
      } else {
        console.log('Cart cleared after checkout');
      }
    });

    // Mock receipt
    const receipt = {
      orderId: `ORD-${Date.now()}`,
      customer: { name, email },
      items: items,
      total: total,
      timestamp: timestamp
    };

    console.log('Receipt generated:', receipt.orderId);
    res.json(receipt);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});

