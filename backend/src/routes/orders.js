const express = require('express');
const pool = require('../db');
// Logger terstruktur diaktifkan pada Tahap 3 (feature/observability).
// const { log } = require('../middleware/logger');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT o.*, p.name AS product_name
       FROM orders o
       LEFT JOIN products p ON o.product_id = p.id
       ORDER BY o.created_at DESC, o.id DESC`
    );
    return res.status(200).json(result.rows);
  } catch (err) {
    console.error(`Failed to fetch orders: ${err.message}`);
    return res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

router.post('/', async (req, res) => {
  const { customer_name: customerName, product_id: productId, quantity } = req.body || {};

  if (!customerName || !productId) {
    return res.status(400).json({ error: 'customer_name and product_id are required' });
  }

  // CATATAN: Pada versi MVP awal sengaja:
  // 1. Belum memvalidasi quantity <= 0 (disimpan untuk hotfix/validate-order-quantity).
  // 2. Memakai Math.random() (Weak PRNG) untuk temuan SonarQube sebelum hardening.
  try {
    const productResult = await pool.query(
      'SELECT id, name, price, stock FROM products WHERE id = $1',
      [productId]
    );

    if (productResult.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = productResult.rows[0];
    const orderQty = Number(quantity);
    const totalPrice = Number(product.price) * orderQty;
    const orderCode = `ORD-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    const insertResult = await pool.query(
      `INSERT INTO orders (order_code, customer_name, product_id, quantity, total_price, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [orderCode, customerName.trim(), product.id, orderQty, totalPrice, 'PENDING']
    );

    return res.status(201).json({
      ...insertResult.rows[0],
      product_name: product.name,
    });
  } catch (err) {
    console.error(`Failed to create order: ${err.message}`);
    return res.status(500).json({ error: 'Failed to create order' });
  }
});

module.exports = router;
