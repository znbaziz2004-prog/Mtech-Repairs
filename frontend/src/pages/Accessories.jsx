import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';

import PageHeader from '../components/PageHeader.jsx';
import CtaBand from '../components/CtaBand.jsx';

import { getAccessories, getImageUrl } from '../utils/api.js';
import { accessories as fallback } from '../data/fallback.js';
import useDocumentMeta from '../utils/useDocumentMeta.js';

import './Accessories.css';

const categories = [
  { key: 'All', label: 'All' },
  { key: 'Cases', label: 'Cases' },
  { key: 'Screen Protectors', label: 'Screen protectors' },
  { key: 'Chargers and cables', label: 'Chargers and cables' },
  { key: 'Audio', label: 'Audio' },
  { key: 'Other', label: 'More' },
];

export default function Accessories() {
  useDocumentMeta(
    'Accessories | Mtech n repairs',
    'Chargers, cables, cases, screen protectors, and more — accessories from Mtech n repairs.'
  );

  const [items, setItems] = useState(fallback);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;

    getAccessories()
      .then((res) => {
        if (active && res.data?.data?.length) {
          setItems(res.data.data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((a) => {
      const matchesCat =
        filter === 'All'
          ? true
          : filter === 'Chargers and cables'
            ? a.category === 'Chargers' || a.category === 'Cables'
            : a.category === filter;

      const matchesSearch =
        !q ||
        String(a.name || '').toLowerCase().includes(q) ||
        String(a.category || '').toLowerCase().includes(q) ||
        String(a.compatibleModels || '').toLowerCase().includes(q);

      return matchesCat && matchesSearch;
    });
  }, [items, filter, search]);

  return (
    <>
      <PageHeader
        eyebrow="Accessories"
        title="Chargers, cables, cases & more."
        subtitle="Everyday essentials to keep your devices charged, protected, and looking good."
      />

      <section className="section">
        <div className="container">
          <div className="acc-toolbar">
            <div className="filter-row acc-filter-row">
              {categories.map((c) => (
                <button
                  key={c.key}
                  className={`filter-pill ${filter === c.key ? 'is-active' : ''}`}
                  onClick={() => setFilter(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="acc-search">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search accessories or device model..."
                aria-label="Search accessories"
              />
            </div>
          </div>

          <div className="acc-grid">
            {visible.map((a) => (
              <div className="acc-card" key={a.id || a.name}>
                <Link to={`/accessories/${a.id}`} className="acc-card__media-link">
                  <div className="acc-card__image">
                    {a.image ? (
                      <img src={getImageUrl(a.image)} alt={a.name} />
                    ) : (
                      <div className="acc-card__placeholder">No photo</div>
                    )}
                  </div>
                </Link>

                <span className="acc-card__cat">{a.category}</span>

                <h3 className="acc-card__name">{a.name}</h3>

                {a.compatibleModels && (
                  <p className="acc-card__compat">Fits: {a.compatibleModels}</p>
                )}

                <div className="acc-card__footer">
                  <span className="mono-tag">£{Number(a.price || 0).toFixed(2)}</span>
                  <Link to={`/accessories/${a.id}`} className="btn btn--ghost acc-card__view-btn">
                    View product
                  </Link>
                </div>
              </div>
            ))}

            {visible.length === 0 && (
              <p className="acc-empty">No accessories match your search right now.</p>
            )}
          </div>
        </div>
      </section>

      <CtaBand
        title="Need it fitted, not just sold?"
        sub="We'll fit screen protectors and check your charging port while you wait."
      />
    </>
  );
}
