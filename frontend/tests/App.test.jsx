import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { getProductImage, storeInfo } from '../src/config/storeInfo.js';

const products = [
  {
    id: 1,
    name: 'Keyboard Mekanikal NuType K68',
    description: 'Keyboard wireless compact.',
    price: '650000.00',
    stock: 25,
  },
  {
    id: 2,
    name: 'Mouse Wireless NuGlide Pro',
    description: 'Mouse ergonomis.',
    price: '320000.00',
    stock: 40,
  },
];

const order = {
  id: 1,
  order_code: 'ORD-TEST01',
  customer_name: 'Siti',
  product_id: 1,
  product_name: products[0].name,
  quantity: 2,
  total_price: '1300000.00',
  status: 'PENDING',
  created_at: '2026-01-01T10:00:00.000Z',
};

function jsonResponse(body, ok = true) {
  return { ok, json: async () => body };
}

function defaultFetch(path, options = {}) {
  if (String(path).startsWith('/api/products')) {
    const url = new URL(String(path), 'http://localhost');
    const search = (url.searchParams.get('search') || '').toLowerCase();
    const filtered = products.filter((product) =>
      product.name.toLowerCase().includes(search)
    );
    return Promise.resolve(jsonResponse(filtered));
  }

  if (path === '/api/orders' && options.method === 'POST') {
    return Promise.resolve(jsonResponse({ ...order, order_code: 'ORD-CREATED1' }));
  }

  if (path === '/api/orders') {
    return Promise.resolve(jsonResponse([]));
  }

  return Promise.resolve(jsonResponse({ error: 'Not found' }, false));
}

describe('NuTech storefront', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(defaultFetch));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads the product catalogue and empty order history', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: products[0].name })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: products[1].name })).toBeInTheDocument();
    expect(await screen.findByText('Belum ada pesanan yang tercatat.')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/products');
    expect(fetch).toHaveBeenCalledWith('/api/orders');
  });

  it('searches the catalogue and resets the search', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });

    fireEvent.change(screen.getByPlaceholderText('Cari nama produk...'), {
      target: { value: 'Mouse' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cari' }));

    expect(await screen.findByRole('heading', { name: products[1].name })).toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/products?search=Mouse'));

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(await screen.findByRole('heading', { name: products[0].name })).toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/products'));
  });

  it('adds items, changes quantity, and creates a pending order', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });

    fireEvent.click(screen.getAllByRole('button', { name: '+ Keranjang' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Tambah jumlah' }));
    fireEvent.change(screen.getByLabelText('Nama Pembeli'), {
      target: { value: 'Siti' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Buat Pesanan Sekarang' }));

    await waitFor(() => expect(screen.getByText(/Pesanan berhasil dibuat/)).toBeInTheDocument());
    const createOrderCall = fetch.mock.calls.find(
      ([path, options]) => path === '/api/orders' && options?.method === 'POST'
    );
    expect(JSON.parse(createOrderCall[1].body)).toEqual({
      customer_name: 'Siti',
      product_id: 1,
      quantity: 2,
    });
    expect(fetch).toHaveBeenCalledWith('/api/orders');
  });

  it('requires a buyer name before checkout', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });
    fireEvent.click(screen.getAllByRole('button', { name: '+ Keranjang' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Buat Pesanan Sekarang' }));

    expect(await screen.findByText('Nama pembeli wajib diisi.')).toBeInTheDocument();
  });

  it('handles checkout failures and lets the user clear cart feedback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((path, options = {}) => {
        if (path === '/api/products') return Promise.resolve(jsonResponse(products));
        if (path === '/api/orders' && options.method === 'POST') {
          return Promise.resolve(jsonResponse({ error: 'Stok tidak cukup' }, false));
        }
        return Promise.resolve(jsonResponse([]));
      })
    );
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });
    fireEvent.click(screen.getAllByRole('button', { name: '+ Keranjang' })[0]);
    fireEvent.change(screen.getByLabelText('Nama Pembeli'), { target: { value: 'Siti' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buat Pesanan Sekarang' }));

    expect(await screen.findByText('Stok tidak cukup')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup pesan' }));
    expect(screen.queryByText('Stok tidak cukup')).not.toBeInTheDocument();
  });

  it('supports the technology and team carousel controls', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });

    const techCarousel = screen.getByRole('region', {
      name: 'Kartu teknologi bertumpuk yang dapat digeser',
    });
    fireEvent.keyDown(techCarousel, { key: 'ArrowRight' });
    fireEvent.keyDown(techCarousel, { key: 'ArrowLeft' });
    fireEvent.click(screen.getAllByRole('button', { name: /^Tampilkan / })[1]);
    fireEvent.pointerDown(techCarousel, { button: 0, clientX: 180 });
    fireEvent.pointerMove(techCarousel, { clientX: 80 });
    fireEvent.pointerUp(techCarousel);

    const teamCarousel = screen.getByLabelText('Kartu tim 4Cihuy melingkar yang dapat digeser');
    fireEvent.click(screen.getByRole('button', { name: 'Anggota berikutnya' }));
    fireEvent.keyDown(teamCarousel, { key: 'ArrowLeft' });
    fireEvent.click(screen.getAllByRole('button', { name: /^Lihat profil / })[1]);
    fireEvent.pointerDown(teamCarousel, { button: 0, clientX: 180 });
    fireEvent.pointerMove(teamCarousel, { clientX: 70 });
    fireEvent.pointerUp(teamCarousel);
    expect(screen.getByLabelText(/^Lihat profil /, { selector: 'button.active' })).toBeInTheDocument();
  });

  it('removes the last cart item and closes the drawer', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });
    fireEvent.click(screen.getAllByRole('button', { name: '+ Keranjang' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Hapus item' }));
    expect(screen.getByText(/Belum ada produk di keranjang/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup keranjang' }));
    expect(screen.queryByLabelText('Keranjang dan checkout')).not.toBeInTheDocument();
  });

  it('shows a message when product loading fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((path) =>
        path === '/api/products'
          ? Promise.resolve(jsonResponse({ error: 'offline' }, false))
          : Promise.resolve(jsonResponse([]))
      )
    );
    render(<App />);

    expect(await screen.findByText('Gagal memuat katalog produk')).toBeInTheDocument();
    expect(await screen.findByText('Produk tidak ditemukan.')).toBeInTheDocument();
  });

  it('uses fallback visuals when product and team images fail', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: products[0].name });

    fireEvent.error(screen.getByRole('img', { name: products[0].name }));
    expect(document.querySelector('.product-index')).toHaveTextContent('01');

    fireEvent.error(screen.getByRole('img', { name: 'Avatar Roblox Nicky' }));
    expect(screen.getByText('NK')).toBeInTheDocument();

    fireEvent.error(screen.getByRole('img', { name: storeInfo.banner.mainImageAlt }));
    expect(
      document.querySelector('.collage-photo-main .collage-img-fallback span')
    ).toHaveTextContent(storeInfo.name);
  });

  it('maps product image categories and uses the fallback image', () => {
    expect(getProductImage('Keyboard Wireless')).toContain('photo-1587829741301');
    expect(getProductImage('Mouse Wireless')).toContain('photo-1527814050087');
    expect(getProductImage('Unknown Product')).toBeTruthy();
  });
});
