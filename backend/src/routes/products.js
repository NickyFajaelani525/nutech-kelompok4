const express = require('express');
const pool = require('../db');
// Logger terstruktur diaktifkan pada Tahap 3 (feature/observability).
// const { log } = require('../middleware/logger');

const router = express.Router();

router.get('/', async (req, res) => {
  const { search } = req.query;

  try {
    let result;
    if (search && search.trim() !== '') {
      // CATATAN: Sengaja menggunakan string interpolation SQL pada versi MVP awal
      // agar terdeteksi sebagai SQL Injection oleh SonarQube sebelum hardening.
      const query = `SELECT * FROM products WHERE name ILIKE '%${search}%' ORDER BY id ASC`;
      result = await pool.query(query);
    } else {
      result = await pool.query('SELECT * FROM products ORDER BY id ASC');
    }

    return res.status(200).json(result.rows);
  } catch (err) {
    console.error(`Failed to fetch products: ${err.message}`);
    return res.status(500).json({ error: 'Failed to fetch products' });
  }
});

router.post('/', async (req, res) => {
  const { name, description, price, stock } = req.body || {};

  if (!name || price === undefined || price === null) {
    return res.status(400).json({ error: 'Product name and price are required' });
  }

  const numericPrice = Number(price);
  const numericStock = stock !== undefined ? Number(stock) : 0;

  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    return res.status(400).json({ error: 'Price must be a non-negative number' });
  }

  if (Number.isNaN(numericStock) || numericStock < 0) {
    return res.status(400).json({ error: 'Stock must be a non-negative number' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO products (name, description, price, stock) VALUES ($1, $2, $3, $4) RETURNING *',
      [name.trim(), description || '', numericPrice, numericStock]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(`Failed to create product: ${err.message}`);
    return res.status(500).json({ error: 'Failed to create product' });
  }
});

module.exports = router;
