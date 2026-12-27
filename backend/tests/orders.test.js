jest.mock('../src/db', () => ({
  query: jest.fn(),
}));

const request = require('supertest');
const pool = require('../src/db');
const app = require('../src/app');

describe('Orders API', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /api/orders returns order history', async () => {
    const mockOrders = [
      {
        id: 1,
        order_code: 'ORD-AB12CD',
        customer_name: 'Budi',
        product_id: 1,
        product_name: 'Keyboard Mekanikal NuType K68',
        quantity: 2,
        total_price: 1300000,
        status: 'PENDING',
      },
    ];
    pool.query.mockResolvedValueOnce({ rows: mockOrders });

    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockOrders);
  });

  test('GET /api/orders returns 500 when database query fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('Orders fetch error'));

    const res = await request(app).get('/api/orders');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Failed to fetch orders');
  });

  test('POST /api/orders creates an order when product exists', async () => {
    const mockProduct = {
      id: 1,
      name: 'Keyboard Mekanikal NuType K68',
      price: 650000,
      stock: 25,
    };
    const mockInserted = {
      id: 10,
      order_code: 'ORD-TEST01',
      customer_name: 'Siti',
      product_id: 1,
      quantity: 2,
      total_price: 1300000,
      status: 'PENDING',
    };

    pool.query
      .mockResolvedValueOnce({ rows: [mockProduct] })
      .mockResolvedValueOnce({ rows: [mockInserted] });

    const res = await request(app).post('/api/orders').send({
      customer_name: 'Siti',
      product_id: 1,
      quantity: 2,
    });

    expect(res.status).toBe(201);
    expect(res.body.customer_name).toBe('Siti');
    expect(res.body.total_price).toBe(1300000);
    expect(res.body.product_name).toBe('Keyboard Mekanikal NuType K68');
    expect(pool.query).toHaveBeenCalledTimes(2);
  });

  test('POST /api/orders returns 400 when customer_name or product_id is missing', async () => {
    const res = await request(app).post('/api/orders').send({ quantity: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('customer_name and product_id are required');
  });

  test('POST /api/orders returns 404 when product is not found', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).post('/api/orders').send({
      customer_name: 'Andi',
      product_id: 999,
      quantity: 1,
    });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Product not found');
  });

  test('POST /api/orders returns 500 when database insert fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('DB write error'));

    const res = await request(app).post('/api/orders').send({
      customer_name: 'Rina',
      product_id: 1,
      quantity: 1,
    });

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Failed to create order');
  });
});
