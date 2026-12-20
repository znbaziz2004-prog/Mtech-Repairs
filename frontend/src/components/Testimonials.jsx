import { useEffect, useState } from 'react';
import { getTestimonials } from '../utils/api.js';
import { testimonials as fallback } from '../data/fallback.js';
import Reveal from './Reveal.jsx';
import './Testimonials.css';

export default function Testimonials() {
  const [items, setItems] = useState(fallback);

  useEffect(() => {
    let active = true;
    getTestimonials()
      .then((res) => {
        if (active && res.data?.data?.length) setItems(res.data.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Duplicate list for seamless continuous horizontal scroll
  const loopItems = [...items, ...items];

  return (
    <section className="section testimonials">
      <div className="container">
        <Reveal>
          <div className="section-head">
            <p className="mono-tag">What customers say</p>
            <h2 className="section-title">Trusted by people who need it fixed right.</h2>
          </div>
        </Reveal>
      </div>

      <div className="testi-marquee">
        <div className="testi-track">
          {loopItems.map((t, i) => (
            <div className="testi-card" key={`${t.name}-${i}`}>
              <div className="testi-card__top">
                <div className="testi-card__stars" aria-label={`${t.rating} out of 5 stars`}>
                  {'★'.repeat(t.rating || 5)}
                  {'☆'.repeat(Math.max(0, 5 - (t.rating || 5)))}
                </div>
                <span className="testi-card__quote" aria-hidden="true">“</span>
              </div>
              <p className="testi-card__msg">&ldquo;{t.message}&rdquo;</p>
              <div className="testi-card__who">
                <span className="testi-card__name">{t.name}</span>
                {t.role && <span className="testi-card__role">{t.role}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
