import { Link } from 'react-router-dom';
import Reveal from './Reveal.jsx';
import './WorkshopShowcase.css';

const gallery = [
  {
    src: '/assets/workshop-repair.jpg',
    tag: 'In-House Lab',
    title: 'Precision Screen & Hardware Repairs',
    desc: 'Every device is opened, diagnosed, and repaired on ESD-safe benches using tested parts.',
    to: '/repairs',
    cta: 'View repair services',
  },
  {
    src: '/assets/microsoldering-lab.jpg',
    tag: 'Level 3 & Level 4',
    title: 'Microsoldering & Board-Level Work',
    desc: 'Stereo-microscope IC replacement, logic board trace repair, and liquid damage recovery.',
    to: '/repairs',
    cta: 'Explore repairs',
  },
  {
    src: '/assets/devices-showcase.jpg',
    tag: 'Devices & Gear',
    title: 'Tested Phones & Everyday Accessories',
    desc: 'Certified new, used, and refurbished handsets alongside fast chargers and protective cases.',
    to: '/buy',
    cta: 'Browse devices',
  },
];

export default function WorkshopShowcase() {
  return (
    <section className="section showcase">
      <div className="container">
        <Reveal>
          <div className="showcase__head">
            <div>
              <p className="mono-tag">Inside our workshop</p>
              <h2 className="section-title">Real tools. Real repairs. Real stock.</h2>
            </div>
            <Link to="/book" className="btn btn--gold showcase__head-cta">
              Book a repair
            </Link>
          </div>
        </Reveal>

        <div className="showcase__grid">
          {gallery.map((item, i) => (
            <Reveal delay={i * 70} key={item.title}>
              <Link to={item.to} className="showcase-card">
                <div className="showcase-card__media">
                  <img src={item.src} alt={item.title} loading="lazy" />
                  <span className="showcase-card__tag">{item.tag}</span>
                </div>
                <div className="showcase-card__body">
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                  <span className="showcase-card__cta">{item.cta} →</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
