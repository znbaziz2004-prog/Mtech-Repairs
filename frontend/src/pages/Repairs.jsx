import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RepairTypeGrid from '../components/RepairTypeGrid.jsx';
import BoardLevel from '../components/BoardLevel.jsx';
import CtaBand from '../components/CtaBand.jsx';
import { IconGear, IconChip, IconShield } from '../components/Icons.jsx';
import { getDevices } from '../utils/api.js';
import { getAllCatalogDevices } from '../data/deviceCatalog.js';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import './InfoStrip.css';
import './Repairs.css';

const capabilities = [
  {
    icon: IconGear,
    image: '/assets/workshop-repair.jpg',
    title: 'Board-Level Repair',
    desc: 'Component-level diagnosis and replacement on the logic board — Level 3.',
  },
  {
    icon: IconChip,
    image: '/assets/microsoldering-lab.jpg',
    title: 'Microsoldering & IC Work',
    desc: 'Precision chip-level soldering for CPU, NAND, and power management faults — Level 4.',
  },
  {
    icon: IconShield,
    image: '/assets/devices-showcase.jpg',
    title: 'Warranty Included',
    desc: 'Every repair is backed by a warranty on parts and workmanship.',
  },
];

export default function Repairs() {
  useDocumentMeta(
    'Repairs | Mtech & Repairs Grays',
    'Screen replacement, battery replacement, charging port repair, board-level microsoldering and IC repairs in Grays, RM17 6NB.',
    'phone repair Grays, iPhone screen replacement RM17, Samsung battery replacement, charging port repair, microsoldering, board level repair, water damage phone repair'
  );

  const navigate = useNavigate();
  const [liveDevices, setLiveDevices] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [showAllModels, setShowAllModels] = useState(false);

  useEffect(() => {
    let active = true;
    getDevices()
      .then((res) => {
        if (active && Array.isArray(res.data?.data)) {
          setLiveDevices(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const allModels = useMemo(() => getAllCatalogDevices(liveDevices), [liveDevices]);

  const brandList = useMemo(() => {
    const set = new Set(allModels.map((m) => m.brand).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [allModels]);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allModels.filter((m) => {
      const matchesBrand = selectedBrand === 'All' || m.brand === selectedBrand;
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q);
      return matchesBrand && matchesSearch;
    });
  }, [allModels, selectedBrand, searchQuery]);

  const isFiltering = selectedBrand !== 'All' || searchQuery.trim().length > 0;
  const visibleModels =
    isFiltering || showAllModels ? filteredModels.slice(0, 28) : filteredModels.slice(0, 12);

  const handleSelectModel = (model) => {
    navigate('/book', {
      state: {
        deviceCategory: model.category,
        brand: model.brand,
        deviceModel: model.name,
      },
    });
  };

  return (
    <>
      {/* Compact dark-gold banner */}
      <section className="repairs-compact-banner">
        <div className="container repairs-compact-banner__inner">
          <div>
            <span className="repairs-compact-banner__eyebrow">
              Professional mobile repairs · Level 3 &amp; Level 4
            </span>
            <h1 className="repairs-compact-banner__title">Expert repairs. Every device.</h1>
            <p className="repairs-compact-banner__sub">
              Pick your model below or book directly for an inspection and quote.
            </p>
          </div>
          <Link to="/book" className="btn btn--gold repairs-compact-banner__cta">
            Book a repair →
          </Link>
        </div>
      </section>

      {/* 1. Prominent Repair Catalogue right at the top */}
      <section className="section repairs-catalogue">
        <div className="container">
          <div className="repairs-catalogue__head">
            <h2 className="repairs-catalogue__title">REPAIR CATALOGUE</h2>
            <p className="section-sub">
              Search for your device model or filter by brand to jump straight into booking.
            </p>
          </div>

          <form
            className="repairs-catalogue__search"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for your device (e.g. iPhone 15, Galaxy S24, iPad...)"
              aria-label="Search for your device"
            />
            {searchQuery && (
              <button
                type="button"
                className="btn btn--ghost repairs-catalogue__clear"
                onClick={() => setSearchQuery('')}
              >
                Clear
              </button>
            )}
            <button type="submit" className="btn btn--gold">
              Search
            </button>
          </form>

          <div className="filter-row repairs-catalogue__brands">
            {brandList.map((b) => (
              <button
                key={b}
                type="button"
                className={`filter-pill ${selectedBrand === b ? 'is-active' : ''}`}
                onClick={() => {
                  setSelectedBrand(b);
                  setShowAllModels(false);
                }}
              >
                {b}
              </button>
            ))}
          </div>

          <div className="repairs-model-grid">
            {visibleModels.map((m) => (
              <button
                type="button"
                key={`${m.brand}-${m.name}-${m.category}`}
                className="repairs-model-card"
                onClick={() => handleSelectModel(m)}
              >
                <span className="repairs-model-card__brand">{m.brand}</span>
                <strong className="repairs-model-card__name">{m.name}</strong>
                <span className="repairs-model-card__cat">{m.category}</span>
              </button>
            ))}
            {filteredModels.length === 0 && (
              <div className="repairs-model-empty">
                <p>No matching models found.</p>
                <button
                  type="button"
                  className="btn btn--gold"
                  onClick={() => navigate('/book')}
                >
                  Book with &ldquo;Model not listed&rdquo;
                </button>
              </div>
            )}
          </div>

          {!isFiltering && filteredModels.length > 12 && (
            <div className="repairs-toggle-wrap">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => setShowAllModels((s) => !s)}
              >
                {showAllModels
                  ? 'Show fewer models'
                  : `Show more models (${Math.min(filteredModels.length, 28)})`}
              </button>
            </div>
          )}
        </div>
      </section>

      <RepairTypeGrid />

      {/* Three information blocks placed BELOW the repair catalogue */}
      <section className="section-tight">
        <div className="container info-strip">
          {capabilities.map((c) => {
            const Icon = c.icon;
            return (
              <div className="info-strip__item" key={c.title}>
                <div className="info-strip__media">
                  <img src={c.image} alt={c.title} loading="lazy" />
                  <span className="info-strip__icon-badge">
                    <Icon className="info-strip__icon" />
                  </span>
                </div>
                <div className="info-strip__body">
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <BoardLevel />

      <CtaBand
        title="Not sure what's wrong?"
        sub="Bring it in for a full diagnostics check — 20 minutes, and you'll know exactly what's going on."
      />
    </>
  );
}
