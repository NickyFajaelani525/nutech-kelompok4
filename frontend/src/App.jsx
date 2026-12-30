import React, { useEffect, useRef, useState } from 'react';
import { storeInfo, getProductImage } from './config/storeInfo.js';

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDateTime(isoString) {
  if (!isoString) {
    return '-';
  }
  return new Date(isoString).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getCircularOffset(index, activeIndex, total) {
  let diff = index - activeIndex;
  if (diff > total / 2) {
    diff -= total;
  }
  if (diff < -total / 2) {
    diff += total;
  }
  return diff;
}

function HighlightIcon({ index }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 3l7 4v5c0 4.5-3 7.9-7 9-4-1.1-7-4.5-7-9V7l7-4z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 6h15l-1.5 9h-12z" />
        <circle cx="9" cy="19" r="1.5" />
        <circle cx="18" cy="19" r="1.5" />
        <path d="M6 6L5 3H2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  );
}

function TechIcon({ tag }) {
  if (tag === 'Frontend') {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
      </svg>
    );
  }
  if (tag === 'Backend') {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M12 2.5L20.5 7.4v9.2L12 21.5 3.5 16.6V7.4L12 2.5z" />
        <path d="M9 10l-2 2 2 2" />
        <path d="M15 10l2 2-2 2" />
        <path d="M13 9l-2 6" />
      </svg>
    );
  }
  if (tag === 'Database') {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <ellipse cx="12" cy="5.5" rx="8" ry="3" />
        <path d="M4 5.5v6.5c0 1.66 3.58 3 8 3s8-1.34 8-3V5.5" />
        <path d="M4 12v6.5c0 1.66 3.58 3 8 3s8-1.34 8-3V12" />
      </svg>
    );
  }
  if (tag === 'Quality') {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l7.5 3.5v5.5c0 4.8-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.7-7.5-9.5V6.5L12 3z" />
        <path d="M8.5 12.2l2.3 2.3 4.7-4.8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 3l8 4.5-8 4.5-8-4.5L12 3z" />
      <path d="M4 12l8 4.5 8-4.5" />
      <path d="M4 16.5L12 21l8-4.5" />
    </svg>
  );
}

const SWIPE_THRESHOLD = 55;

export default function App() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [heroMainBroken, setHeroMainBroken] = useState(false);
  const [heroSubBroken, setHeroSubBroken] = useState(false);
  const [brokenImages, setBrokenImages] = useState({});
  const [brokenAvatars, setBrokenAvatars] = useState({});

  const [activeTechIndex, setActiveTechIndex] = useState(0);
  const [techDragX, setTechDragX] = useState(0);
  const [techDragging, setTechDragging] = useState(false);
  const techPointerRef = useRef({ startX: 0, moved: false, pointerId: null });

  const [activeTeamIndex, setActiveTeamIndex] = useState(0);
  const [teamDragX, setTeamDragX] = useState(0);
  const [teamDragging, setTeamDragging] = useState(false);
  const teamPointerRef = useRef({ startX: 0, moved: false, pointerId: null });
  const teamCarouselRef = useRef(null);

  const totalTeam = storeInfo.team.length;
  const totalTech = storeInfo.techStack.length;

  async function fetchProducts(keyword = '') {
    setLoadingProducts(true);
    try {
      const trimmed = keyword.trim();
      const query = trimmed ? `?search=${encodeURIComponent(trimmed)}` : '';
      const response = await fetch(`/api/products${query}`);
      if (!response.ok) {
        throw new Error('Gagal memuat katalog produk');
      }
      const data = await response.json();
      setProducts(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoadingProducts(false);
    }
  }

  async function fetchOrders() {
    setLoadingOrders(true);
    try {
      const response = await fetch('/api/orders');
      if (!response.ok) {
        throw new Error('Gagal memuat riwayat pesanan');
      }
      const data = await response.json();
      setOrders(data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoadingOrders(false);
    }
  }

  useEffect(() => {
    fetchProducts('');
    fetchOrders();
  }, []);

  useEffect(() => {
    const targets = document.querySelectorAll('.reveal');
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function handleSearchSubmit(event) {
    event.preventDefault();
    fetchProducts(search);
  }

  function addToCart(product) {
    setFeedback(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function updateCartQuantity(productId, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(productId) {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  }

  // Smooth Swipe / Drag Handlers for Tech Stack Deck
  function prevTech() {
    setActiveTechIndex((prev) => (prev - 1 + totalTech) % totalTech);
  }

  function nextTech() {
    setActiveTechIndex((prev) => (prev + 1) % totalTech);
  }

  function onTechPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) {
      return;
    }
    techPointerRef.current = {
      startX: event.clientX,
      moved: false,
      pointerId: event.pointerId,
    };
    setTechDragging(true);
    setTechDragX(0);
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function onTechPointerMove(event) {
    if (!techDragging) {
      return;
    }
    const delta = event.clientX - techPointerRef.current.startX;
    if (Math.abs(delta) > 8) {
      techPointerRef.current.moved = true;
    }
    setTechDragX(Math.max(-190, Math.min(190, delta)));
  }

  function finishTechDrag() {
    if (!techDragging) {
      return;
    }
    if (techDragX <= -SWIPE_THRESHOLD) {
      nextTech();
    } else if (techDragX >= SWIPE_THRESHOLD) {
      prevTech();
    }
    setTechDragging(false);
    setTechDragX(0);
  }

  // Smooth Swipe / Drag Handlers for Circular Team Carousel
  function prevTeam() {
    setActiveTeamIndex((prev) => (prev - 1 + totalTeam) % totalTeam);
  }

  function nextTeam() {
    setActiveTeamIndex((prev) => (prev + 1) % totalTeam);
  }

  function onTeamPointerDown(event) {
    if (event.target.closest('.carousel-arrow')) {
      return;
    }
    if (event.button !== undefined && event.button !== 0) {
      return;
    }
    teamPointerRef.current = {
      startX: event.clientX,
      moved: false,
      pointerId: event.pointerId,
    };
    setTeamDragging(true);
    setTeamDragX(0);
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  function onTeamPointerMove(event) {
    if (!teamDragging) {
      return;
    }
    const delta = event.clientX - teamPointerRef.current.startX;
    if (Math.abs(delta) > 8) {
      teamPointerRef.current.moved = true;
    }
    setTeamDragX(Math.max(-220, Math.min(220, delta)));
  }

  function finishTeamDrag() {
    if (!teamDragging) {
      return;
    }
    if (teamDragX <= -SWIPE_THRESHOLD) {
      nextTeam();
    } else if (teamDragX >= SWIPE_THRESHOLD) {
      prevTeam();
    }
    setTeamDragging(false);
    setTeamDragX(0);
  }

  useEffect(() => {
    const el = teamCarouselRef.current;
    if (!el) {
      return undefined;
    }
    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') {
        setActiveTeamIndex((prev) => (prev - 1 + totalTeam) % totalTeam);
      } else if (event.key === 'ArrowRight') {
        setActiveTeamIndex((prev) => (prev + 1) % totalTeam);
      }
    };
    el.addEventListener('keydown', onKeyDown);
    return () => el.removeEventListener('keydown', onKeyDown);
  }, [totalTeam]);

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  async function handleCheckout(event) {
    event.preventDefault();
    setFeedback(null);

    if (!customerName.trim()) {
      setFeedback({ type: 'error', text: 'Nama pembeli wajib diisi.' });
      return;
    }

    if (cart.length === 0) {
      setFeedback({ type: 'error', text: 'Keranjang masih kosong.' });
      return;
    }

    setSubmitting(true);
    try {
      const createdCodes = [];
      for (const item of cart) {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_name: customerName.trim(),
            product_id: item.id,
            quantity: item.quantity,
          }),
        });

        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || 'Checkout gagal diproses');
        }
        createdCodes.push(payload.order_code);
      }

      setCart([]);
      setCustomerName('');
      setCartOpen(false);
      setFeedback({
        type: 'success',
        text: `Pesanan berhasil dibuat (${createdCodes.join(', ')}).`,
      });
      await fetchOrders();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  const activeMember = storeInfo.team[activeTeamIndex];

  return (
    <div className="page">
      {/* Sticky Navbar */}
      <nav className="navbar" aria-label="Navigasi utama">
        <div className="nav-inner">
          <a href="#beranda" className="brand">
            <img
              src={storeInfo.logoUrl}
              alt={`Logo ${storeInfo.name}`}
              className="brand-logo"
            />
            <span>
              <strong>{storeInfo.name}</strong>
              <small>{storeInfo.teamLabel}</small>
            </span>
          </a>

          <div className="nav-links">
            <a href="#beranda">Beranda</a>
            <a href="#produk">Produk</a>
            <a href="#pesanan">Riwayat</a>
            <a href="#tentang">Tentang</a>
            <a href="#tim">Tim 4Cihuy</a>
          </div>

          <button
            type="button"
            className="cart-trigger"
            onClick={() => setCartOpen(true)}
            aria-label="Buka keranjang belanja"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6h15l-1.5 9h-12z" />
              <circle cx="9" cy="19" r="1.5" />
              <circle cx="18" cy="19" r="1.5" />
              <path d="M6 6L5 3H2" />
            </svg>
            <span>Keranjang</span>
            <span className="cart-badge">{cartItemCount}</span>
          </button>
        </div>
      </nav>

      {/* Hero Banner with Layered Company Collage */}
      <header id="beranda" className="hero">
        <div className="hero-glow hero-glow-teal" aria-hidden="true" />
        <div className="hero-glow hero-glow-coral" aria-hidden="true" />

        <div className="section-inner hero-grid">
          <div className="hero-copy hero-enter">
            <span className="hero-badge">{storeInfo.banner.badge}</span>
            <h1>{storeInfo.banner.headline}</h1>
            <p className="hero-desc">{storeInfo.banner.description}</p>

            <div className="hero-actions">
              <a href="#produk" className="btn btn-accent btn-lg">
                {storeInfo.banner.primaryCta}
              </a>
              <a href="#tentang" className="btn btn-outline-light btn-lg">
                {storeInfo.banner.secondaryCta}
              </a>
            </div>
          </div>

          {/* Layered Collage Inspired by Stacked Card Aesthetic */}
          <div className="hero-collage hero-enter-delay">
            {/* Decorative Geometric Shapes */}
            <div className="collage-shape shape-circle" aria-hidden="true" />
            <div className="collage-shape shape-grid" aria-hidden="true" />
            <div className="collage-shape shape-arc" aria-hidden="true" />

            {/* Top Pill Chip */}
            <div className="collage-pill pill-top">
              <span>{storeInfo.banner.topChip}</span>
            </div>

            {/* Secondary Stacked Photo Behind */}
            <div className="collage-photo-back">
              {!heroSubBroken ? (
                <img
                  src={storeInfo.banner.secondaryImageUrl}
                  alt={storeInfo.banner.secondaryImageAlt}
                  className="collage-img"
                  decoding="async"
                  onError={() => setHeroSubBroken(true)}
                />
              ) : (
                <div className="collage-img-fallback" />
              )}
            </div>

            {/* Primary Tilted Company Photo */}
            <div className="collage-photo-main">
              {!heroMainBroken ? (
                <img
                  src={storeInfo.banner.mainImageUrl}
                  alt={storeInfo.banner.mainImageAlt}
                  className="collage-img"
                  decoding="async"
                  onError={() => setHeroMainBroken(true)}
                />
              ) : (
                <div className="collage-img-fallback">
                  <span>{storeInfo.name}</span>
                </div>
              )}
            </div>

            {/* Floating Mini Cards */}
            <div className="float-card float-top-left">
              <span className="fc-label">{storeInfo.banner.floatingCards.topLeft.label}</span>
              <strong className="fc-val">{storeInfo.banner.floatingCards.topLeft.value}</strong>
              <span className="fc-note">{storeInfo.banner.floatingCards.topLeft.note}</span>
            </div>

            <div className="float-card float-right-mid">
              <span className="fc-label">{storeInfo.banner.floatingCards.rightMid.label}</span>
              <strong className="fc-val">{storeInfo.banner.floatingCards.rightMid.value}</strong>
              <span className="fc-chip">{storeInfo.banner.floatingCards.rightMid.badge}</span>
            </div>

            <div className="float-card float-bottom-left">
              <span className="fc-label">{storeInfo.banner.floatingCards.bottomLeft.label}</span>
              <strong className="fc-val fc-teal">
                {storeInfo.banner.floatingCards.bottomLeft.value}
              </strong>
            </div>

            <div className="collage-pill pill-bottom">
              <span>{storeInfo.banner.bottomChip}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Value Highlights Strip */}
      <section className="highlights" aria-label="Keunggulan layanan">
        <div className="section-inner highlights-grid">
          {storeInfo.highlights.map((item, idx) => (
            <div key={item.title} className="highlight-card">
              <div className="highlight-icon">
                <HighlightIcon index={idx} />
              </div>
              <div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <main>
        {/* Feedback Banner */}
        {feedback && (
          <div className="section-inner toast-wrap">
            <div className={`alert alert-${feedback.type}`} role="status">
              <span>{feedback.text}</span>
              <button
                type="button"
                className="alert-close"
                onClick={() => setFeedback(null)}
                aria-label="Tutup pesan"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Produk Section */}
        <section id="produk" className="section reveal">
          <div className="section-inner">
            <div className="section-header">
              <div>
                <span className="section-eyebrow">Katalog</span>
                <h2>Produk Pilihan</h2>
                <p className="section-sub">
                  Pilih perangkat favoritmu dan tambahkan langsung ke keranjang.
                </p>
              </div>

              <form className="search-form" onSubmit={handleSearchSubmit}>
                <input
                  type="text"
                  placeholder="Cari nama produk..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  Cari
                </button>
                {search && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setSearch('');
                      fetchProducts('');
                    }}
                  >
                    Reset
                  </button>
                )}
              </form>
            </div>

            {loadingProducts ? (
              <div className="empty-state">Memuat katalog produk...</div>
            ) : products.length === 0 ? (
              <div className="empty-state">Produk tidak ditemukan.</div>
            ) : (
              <div className="product-grid">
                {products.map((product, index) => {
                  const imageUrl = getProductImage(product.name);
                  const imageFailed = Boolean(brokenImages[product.id]);

                  return (
                    <article key={product.id} className="product-card">
                      <div className="product-visual">
                        {!imageFailed ? (
                          <img
                            src={imageUrl}
                            alt={product.name}
                            className="product-img"
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                            }
                          />
                        ) : (
                          <span className="product-index">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                        )}
                        <span className="product-stock-pill">
                          Stok {product.stock}
                        </span>
                      </div>

                      <div className="product-body">
                        <h3>{product.name}</h3>
                        <p className="product-desc">
                          {product.description || 'Tidak ada deskripsi tambahan.'}
                        </p>

                        <div className="product-footer">
                          <div className="price">{formatRupiah(product.price)}</div>
                          <button
                            type="button"
                            className="btn btn-accent"
                            onClick={() => addToCart(product)}
                          >
                            + Keranjang
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Riwayat Pesanan Section */}
        <section id="pesanan" className="section section-alt reveal">
          <div className="section-inner">
            <div className="section-header">
              <div>
                <span className="section-eyebrow">Transaksi</span>
                <h2>Riwayat Pesanan</h2>
                <p className="section-sub">
                  Pantau daftar pesanan terbaru yang tercatat di sistem kami.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-teal"
                onClick={fetchOrders}
                disabled={loadingOrders}
              >
                {loadingOrders ? 'Memuat...' : 'Muat Ulang'}
              </button>
            </div>

            <div className="card table-card">
              {loadingOrders && orders.length === 0 ? (
                <p className="muted pad-lg">Memuat riwayat pesanan...</p>
              ) : orders.length === 0 ? (
                <p className="muted pad-lg">Belum ada pesanan yang tercatat.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Pembeli</th>
                        <th>Produk</th>
                        <th>Qty</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Waktu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td className="mono">{order.order_code}</td>
                          <td>{order.customer_name}</td>
                          <td>{order.product_name || `Produk #${order.product_id}`}</td>
                          <td>{order.quantity}</td>
                          <td className="price-cell">{formatRupiah(order.total_price)}</td>
                          <td>
                            <span className="status-badge">{order.status}</span>
                          </td>
                          <td className="muted small">{formatDateTime(order.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* About & Smooth Swipeable Stacked Tech Cards + Circular Team Showcase */}
        <section id="tentang" className="section reveal">
          <div className="section-inner">
            <div className="about-grid">
              <div className="about-copy">
                <span className="section-eyebrow">{storeInfo.about.eyebrow}</span>
                <h2>{storeInfo.about.title}</h2>
                {storeInfo.about.paragraphs.map((paragraph, idx) => (
                  <p key={idx} className="about-text">
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* Smooth Swipeable Stacked Tech Cards */}
              <div className="tech-stack-wrap">
                <div className="tech-stack-label">
                  <span>Teknologi Kami</span>
                </div>

                <div
                  className={`tech-stack ${techDragging ? 'is-dragging' : ''}`}
                  role="region"
                  aria-roledescription="carousel"
                  onPointerDown={onTechPointerDown}
                  onPointerMove={onTechPointerMove}
                  onPointerUp={finishTechDrag}
                  onPointerCancel={finishTechDrag}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      nextTech();
                    } else if (e.key === 'ArrowLeft') {
                      prevTech();
                    }
                  }}
                  aria-label="Kartu teknologi bertumpuk yang dapat digeser"
                >
                  {storeInfo.techStack.map((tech, idx) => {
                    const depth = (idx - activeTechIndex + totalTech) % totalTech;
                    const isFront = depth === 0;
                    const isVisibleDepth = depth <= 3;

                    const baseX = depth * 11;
                    const baseY = depth * 13;
                    const baseScale = 1 - depth * 0.045;
                    const baseRotate =
                      depth === 0 ? 0 : (depth % 2 === 0 ? -2.2 : 2.2) * depth * 0.7;

                    const dragShiftX = isFront ? techDragX : techDragX * -0.06;
                    const dragRotate = isFront ? techDragX * 0.055 : 0;

                    return (
                      <div
                        key={tech.tag}
                        className={`tech-card tech-accent-${tech.accent} ${isFront ? 'is-front' : ''}`}
                        style={{
                          transform: `translate(${baseX + dragShiftX}px, ${baseY}px) scale(${baseScale}) rotate(${baseRotate + dragRotate}deg)`,
                          zIndex: totalTech - depth,
                          opacity: isVisibleDepth
                            ? isFront && techDragging
                              ? Math.max(0.75, 1 - Math.abs(techDragX) / 500)
                              : 1 - depth * 0.14
                            : 0,
                          transition: techDragging
                            ? 'none'
                            : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease',
                        }}
                      >
                        <div className="tech-card-head">
                          <div className="tech-brand-row">
                            <span className="tech-icon-box" aria-hidden="true">
                              <TechIcon tag={tech.tag} />
                            </span>
                            <span className="tech-tag">{tech.tag}</span>
                          </div>
                          <span className="tech-num">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <h3>{tech.title}</h3>
                        <p>{tech.desc}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="tech-dots" aria-label="Pilih kartu teknologi">
                  {storeInfo.techStack.map((tech, idx) => (
                    <button
                      key={tech.tag}
                      type="button"
                      className={`dot-btn ${activeTechIndex === idx ? 'active' : ''}`}
                      onClick={() => setActiveTechIndex(idx)}
                      aria-label={`Tampilkan ${tech.title}`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Smooth Swipeable Circular Stacked Team Carousel */}
            <div id="tim" className="team-block">
              <div className="team-heading">
                <span className="section-eyebrow">{storeInfo.teamSection.eyebrow}</span>
                <h3>{storeInfo.teamSection.title}</h3>
                <p className="section-sub">{storeInfo.teamSection.subtitle}</p>
              </div>

              <section
                ref={teamCarouselRef}
                className={`team-carousel ${teamDragging ? 'is-dragging' : ''}`}
                aria-roledescription="carousel"
                onPointerDown={onTeamPointerDown}
                onPointerMove={onTeamPointerMove}
                onPointerUp={finishTeamDrag}
                onPointerCancel={finishTeamDrag}
                aria-label="Kartu tim 4Cihuy melingkar yang dapat digeser"
              >
                <button
                  type="button"
                  className="carousel-arrow carousel-prev"
                  onClick={prevTeam}
                  aria-label="Anggota sebelumnya"
                >
                  ‹
                </button>

                <div className="team-ring-stage">
                  {storeInfo.team.map((member, idx) => {
                    const offset = getCircularOffset(idx, activeTeamIndex, totalTeam);
                    const absOffset = Math.abs(offset);
                    const visible = absOffset <= 2;

                    const progressDrag = teamDragX / 210;
                    const liveOffset = offset + progressDrag;
                    const absLive = Math.abs(liveOffset);

                    const translateX = liveOffset * 176;
                    const translateY = absLive * absLive * 18;
                    const rotate = liveOffset * 13;
                    const scale = Math.max(0.66, 1 - absLive * 0.14);
                    const opacity =
                      absOffset <= 3
                        ? Math.max(0, 1 - absLive * 0.24)
                        : 0;
                    const avatarFailed = Boolean(brokenAvatars[member.name]);

                    return (
                      <article
                        key={member.name}
                        className={`ring-card ${offset === 0 ? 'is-active' : ''} ${member.isLead ? 'is-lead' : ''}`}
                        onClick={() => {
                          if (!teamPointerRef.current.moved) {
                            setActiveTeamIndex(idx);
                          }
                        }}
                        style={{
                          transform: `translate(-50%, 0) translate(${translateX}px, ${translateY}px) rotate(${rotate}deg) scale(${scale})`,
                          zIndex: 20 - Math.round(absLive * 4),
                          opacity: visible || teamDragging ? opacity : 0,
                          pointerEvents: visible ? 'auto' : 'none',
                          transition: teamDragging
                            ? 'none'
                            : 'transform 0.58s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease, border-color 0.25s ease, box-shadow 0.35s ease',
                        }}
                      >
                        {member.isLead && (
                          <span className="lead-crown-pill" title="Ketua Tim 4Cihuy">
                            ★ Ketua
                          </span>
                        )}
                        <div className="ring-avatar-box" data-division={member.division}>
                          {!avatarFailed ? (
                            <img
                              src={member.avatarUrl}
                              alt={`Avatar Roblox ${member.name}`}
                              className="ring-avatar-img"
                              draggable="false"
                              loading="lazy"
                              decoding="async"
                              onError={() =>
                                setBrokenAvatars((prev) => ({
                                  ...prev,
                                  [member.name]: true,
                                }))
                              }
                            />
                          ) : (
                            <span className="ring-avatar-fallback">{member.initials}</span>
                          )}
                        </div>
                        <div className="ring-card-meta">
                          <h4>{member.name}</h4>
                          <span className="division-badge" data-division={member.division}>
                            {member.division}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="carousel-arrow carousel-next"
                  onClick={nextTeam}
                  aria-label="Anggota berikutnya"
                >
                  ›
                </button>
              </section>

              {/* Active Member Details Below the Circular Cards */}
              <div className="active-member-detail" key={activeMember.name}>
                <div className="detail-top">
                  <h4>{activeMember.name}</h4>
                  <span className="division-badge" data-division={activeMember.division}>
                    {activeMember.isLead ? '★ Ketua Tim' : activeMember.division}
                  </span>
                </div>
                <p>{activeMember.role}</p>
                <div className="team-dots-row">
                  <div className="tech-dots" aria-label="Pilih anggota tim">
                    {storeInfo.team.map((member, idx) => (
                      <button
                        key={member.name}
                        type="button"
                        className={`dot-btn ${activeTeamIndex === idx ? 'active' : ''}`}
                        onClick={() => setActiveTeamIndex(idx)}
                        aria-label={`Lihat profil ${member.name}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="section-inner footer-inner">
          <div>
            <div className="footer-brand">
              <img
                src={storeInfo.logoUrl}
                alt={`Logo ${storeInfo.name}`}
                className="brand-logo"
              />
              <strong>{storeInfo.name}</strong>
            </div>
            <p className="footer-tagline">{storeInfo.tagline}</p>
          </div>

          <div className="footer-links">
            <a href="#beranda">Beranda</a>
            <a href="#produk">Produk</a>
            <a href="#pesanan">Riwayat</a>
            <a href="#tentang">Tentang</a>
            <a href="#tim">Tim 4Cihuy</a>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="section-inner">{storeInfo.footerText}</div>
        </div>
      </footer>

      {/* Slide-over Cart Drawer */}
      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside
            className="drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Keranjang dan checkout"
          >
            <div className="drawer-head">
              <div>
                <h3>Keranjang Belanja</h3>
                <span className="muted small">{cartItemCount} item dipilih</span>
              </div>
              <button
                type="button"
                className="drawer-close"
                onClick={() => setCartOpen(false)}
                aria-label="Tutup keranjang"
              >
                ×
              </button>
            </div>

            <div className="drawer-body">
              {cart.length === 0 ? (
                <div className="empty-state">
                  Belum ada produk di keranjang. Pilih produk dari katalog untuk mulai checkout.
                </div>
              ) : (
                <ul className="cart-list">
                  {cart.map((item) => (
                    <li key={item.id} className="cart-item">
                      <div>
                        <div className="cart-name">{item.name}</div>
                        <div className="muted small">
                          {formatRupiah(item.price)} × {item.quantity}
                        </div>
                      </div>
                      <div className="cart-actions">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateCartQuantity(item.id, -1)}
                          aria-label="Kurangi jumlah"
                        >
                          −
                        </button>
                        <span className="qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateCartQuantity(item.id, 1)}
                          aria-label="Tambah jumlah"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => removeFromCart(item.id)}
                          aria-label="Hapus item"
                        >
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="drawer-footer">
              <div className="cart-total">
                <span>Total Pembayaran</span>
                <strong>{formatRupiah(cartTotal)}</strong>
              </div>

              <form className="checkout-form" onSubmit={handleCheckout}>
                <label htmlFor="customerName">Nama Pembeli</label>
                <input
                  id="customerName"
                  type="text"
                  placeholder="Contoh: Budi Santoso"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-accent btn-block btn-lg"
                  disabled={submitting || cart.length === 0}
                >
                  {submitting ? 'Memproses...' : 'Buat Pesanan Sekarang'}
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
