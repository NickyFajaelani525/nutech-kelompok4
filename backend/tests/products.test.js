jest.mock('../src/db', () => ({
  query: jest.fn(),
}));

const request = require('supertest');
const pool = require('../src/db');
const app = require('../src/app');

describe('Products API', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /api/products returns all products', async () => {
    const mockProducts = [
      { id: 1, name: 'Keyboard Mekanikal NuType K68', price: 650000, stock: 25 },
      { id: 2, name: 'Mouse Wireless NuGlide Pro', price: 320000, stock: 40 },
    ];
    pool.query.mockResolvedValueOnce({ rows: mockProducts });

    const res = await request(app).get('/api/products');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockProducts);
    expect(pool.query).toHaveBeenCalledWith('SELECT * FROM products ORDER BY id ASC');
  });

  test('GET /api/products?search=Keyboard filters products by name', async () => {
    const filtered = [
      { id: 1, name: 'Keyboard Mekanikal NuType K68', price: 650000, stock: 25 },
    ];
    pool.query.mockResolvedValueOnce({ rows: filtered });

    const res = await request(app).get('/api/products?search=Keyboard');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(filtered);
    expect(pool.query).toHaveBeenCalledTimes(1);
    expect(pool.query).toHaveBeenCalledWith(
      'SELECT * FROM products WHERE name ILIKE $1 ORDER BY id ASC',
      ['%Keyboard%']
    );
  });

  test('GET /api/products returns 500 when database query fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('Query error'));

    const res = await request(app).get('/api/products');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Failed to fetch products');
  });

  test('POST /api/products creates a new product', async () => {
    const created = {
      id: 3,
      name: 'Headset NuSound Studio',
      description: 'Headset wired monitoring',
      price: 450000,
      stock: 15,
    };
    pool.query.mockResolvedValueOnce({ rows: [created] });

    const res = await request(app).post('/api/products').send({
      name: 'Headset NuSound Studio',
      description: 'Headset wired monitoring',
      price: 450000,
      stock: 15,
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(created);
  });

  test('POST /api/products returns 400 when required fields are missing', async () => {
    const res = await request(app).post('/api/products').send({
      description: 'Tanpa nama dan harga',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Product name and price are required');
  });

  test('POST /api/products returns 400 when price or stock is negative', async () => {
    const badPrice = await request(app).post('/api/products').send({
      name: 'Item Negatif',
      price: -100,
      stock: 5,
    });
    expect(badPrice.status).toBe(400);

    const badStock = await request(app).post('/api/products').send({
      name: 'Item Stok Negatif',
      price: 10000,
      stock: -2,
    });
    expect(badStock.status).toBe(400);
  });

  test('POST /api/products returns 500 when database insert fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('Insert error'));

    const res = await request(app).post('/api/products').send({
      name: 'Produk Error',
      price: 50000,
    });

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Failed to create product');
  });
});
