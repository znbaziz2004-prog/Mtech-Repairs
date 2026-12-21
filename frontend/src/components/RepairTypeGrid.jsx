import { useState } from 'react';
import { Link } from 'react-router-dom';
import Reveal from './Reveal.jsx';
import repairTypes from '../data/repairTypes.js';
import { IconGear } from './Icons.jsx';
import './RepairTypeGrid.css';

export default function RepairTypeGrid() {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? repairTypes : repairTypes.slice(0, 6);

  return (
    <section className="section rtg-section">
      <div className="container">
        <Reveal>
          <div className="section-head rtg-head">
            <p className="mono-tag">Repair services</p>
            <h2 className="section-title">Popular repairs &amp; services</h2>
            <p className="section-sub">
              Select a repair service to book your device in — your exact quote is confirmed after inspection.
            </p>
          </div>
        </Reveal>

        <div className="rtg-grid">
          {visible.map((r, i) => (
            <Reveal delay={(i % 3) * 60} key={r.key}>
              <div className="rtg-card">
                <IconGear className="rtg-card__icon" />
                <h3 className="rtg-card__title">{r.label}</h3>
                <p className="rtg-card__desc">{r.desc}</p>
                <div className="rtg-card__meta">
                  <span className="rtg-card__time">Est. time: {r.time}</span>
                </div>
                <Link
                  to="/book"
                  state={{ service: r.label }}
                  className="rtg-card__link"
                >
                  Book repair →
                </Link>
              </div>
            </Reveal>
          ))}
        </div>

        {repairTypes.length > 6 && (
          <div className="rtg-toggle-wrap">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setShowAll((s) => !s)}
            >
              {showAll ? 'Show fewer services' : `View all ${repairTypes.length} repair services`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
