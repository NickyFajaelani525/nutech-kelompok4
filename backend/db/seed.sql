-- Seed Data Contoh NuTech Digital E-Commerce (Kelompok 4G)
-- Berisi 2 data dummy contoh. Sisanya dapat ditambahkan oleh Tim Laporan.
--
-- Petunjuk format INSERT produk baru:
-- INSERT INTO products (name, description, price, stock) VALUES
--   ('Nama Produk', 'Deskripsi singkat produk', 150000.00, 10);

INSERT INTO products (name, description, price, stock)
SELECT
  'Keyboard Mekanikal NuType K68',
  'Keyboard mekanikal compact 68% wireless dengan switch brown hot-swappable.',
  650000.00,
  25
WHERE NOT EXISTS (
  SELECT 1 FROM products WHERE name = 'Keyboard Mekanikal NuType K68'
);

INSERT INTO products (name, description, price, stock)
SELECT
  'Mouse Wireless NuGlide Pro',
  'Mouse ergonomis dual-mode (Bluetooth & 2.4GHz) dengan sensor optik 16000 DPI.',
  320000.00,
  40
WHERE NOT EXISTS (
  SELECT 1 FROM products WHERE name = 'Mouse Wireless NuGlide Pro'
);
