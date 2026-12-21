import { Link } from 'react-router-dom';
import Reveal from './Reveal.jsx';
import { IconChip, IconGear, IconPulse, IconShield } from './Icons.jsx';
import './BoardLevel.css';

const highlights = [
  { icon: IconGear, label: 'Board-level repairs', desc: 'Logic board trace & short-circuit fixes' },
  { icon: IconChip, label: 'Microsoldering', desc: 'Precision SMD & BGA chip work' },
  { icon: IconShield, label: 'IC work', desc: 'Charging, power & audio IC replacement' },
  { icon: IconPulse, label: 'Circuit diagnostics', desc: 'Thermal & oscilloscope fault finding' },
  { icon: IconGear, label: 'Component replacement', desc: 'Connectors, filters & micro-parts' },
  { icon: IconChip, label: 'Motherboard repairs', desc: 'Multi-layer board & water recovery' },
];

export default function BoardLevel() {
  return (
    <section className="board-level">
      <div className="board-level__grid" aria-hidden="true" />
      <div className="container board-level__split">
        <div className="board-level__left">
          <Reveal>
            <span className="board-level__badge">Level 3 &amp; Level 4 Specialist</span>
            <h2 className="board-level__title">Beyond basic repairs</h2>
            <p className="board-level__sub">
              Advanced board-level expertise for complex device faults — technical
              work at component level that goes further than a standard part swap.
            </p>
            <div className="board-level__actions">
              <a
                href="https://wa.me/447405070441?text=Hi%20Mtech%20%26%20Repairs%2C%20I%20would%20like%20to%20talk%20to%20a%20specialist%20about%20a%20repair."
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--gold board-level__cta"
              >
                Talk to a specialist
              </a>
              <Link to="/book" className="btn btn--ghost board-level__book">
                Book a repair →
              </Link>
            </div>
          </Reveal>
        </div>

        <div className="board-level__right">
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <Reveal delay={i * 50} key={h.label} className="board-level__tile">
                <span className="board-level__tile-icon-wrap">
                  <Icon className="board-level__tile-icon" />
                </span>
                <div>
                  <h3>{h.label}</h3>
                  <p>{h.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
