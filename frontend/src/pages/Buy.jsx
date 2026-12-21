import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getImageUrl, getProducts } from '../utils/api.js';
import { products as fallbackProducts } from '../data/fallback.js';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import './BuySell.css';

const conditions = ['All', 'New', 'Used', 'Refurbished'];

export default function Buy() {
  useDocumentMeta(
    'Buy Refurbished & New Phones | Mtech & Repairs Grays',
    'Shop tested new, used, and refurbished iPhones and Samsung phones with warranty at Mtech & Repairs, Grays RM17 6NB.',
    'buy refurbished iPhone Grays, used phones for sale RM17, unlocked smartphones UK, refurbished Samsung Galaxy Grays'
  );

  const [products, setProducts] = useState(fallbackProducts);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    getProducts()
      .then((res) => {
        if (active && res.data?.data?.length) setProducts(res.data.data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const condOk = filter === 'All' || p.condition === filter;
      const searchOk =
        !q ||
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q) ||
        String(p.storage || '').toLowerCase().includes(q);
      return condOk && searchOk;
    });
  }, [products, filter, search]);

  return (
    <>
      <section className="bs-compact-banner">
        <div className="container bs-compact-banner__inner">
          <div>
            <span className="bs-compact-banner__eyebrow">Buy Phones</span>
            <h1 className="bs-compact-banner__title">Devices in stock</h1>
            <p className="bs-compact-banner__sub">
              New, used, and refurbished handsets — tested, unlocked, and backed by warranty.
            </p>
          </div>
          <Link to="/sell" className="btn btn--gold bs-compact-banner__cta">
            Sell your device →
          </Link>
        </div>
      </section>

      <section className="section bs-shop-section">
        <div className="container">
          <div className="bs-toolbar">
            <div className="filter-row bs-filter-row">
              {conditions.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`filter-pill ${filter === c ? 'is-active' : ''}`}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="bs-search">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search phone model or brand..."
                aria-label="Search phones"
              />
            </div>
          </div>

          <div className="product-grid">
            {visible.map((p) => (
              <Link
                to={`/buy/${p.id}`}
                className="product-card"
                key={p.id || p.name + p.condition}
              >
                <div className="product-card__image">
                  {p.image ? (
                    <img src={getImageUrl(p.image)} alt={p.name} loading="lazy" />
                  ) : (
                    <div className="product-card__placeholder">No photo</div>
                  )}
                </div>

                <div className="product-card__body">
                  <div className="product-card__top">
                    <span className="product-card__condition">{p.condition}</span>
                    <span className="product-card__price">£{Number(p.price || 0).toFixed(2)}</span>
                  </div>

                  <h3 className="product-card__name">{p.name}</h3>

                  <p className="product-card__specs">
                    {[p.storage, p.color, p.networkStatus].filter(Boolean).join(' · ') || p.brand}
                  </p>

                  <span className="product-card__btn">View device →</span>
                </div>
              </Link>
            ))}

            {visible.length === 0 && (
              <p className="product-empty">No devices match your search right now.</p>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
