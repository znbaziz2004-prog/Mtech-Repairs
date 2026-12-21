import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { sendContactMessage } from '../utils/api.js';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import '../styles/forms.css';
import './Contact.css';

export default function Contact() {
  useDocumentMeta(
    'Contact Us | Mtech & Repairs — 23 High Street, Grays RM17 6NB',
    'Visit Mtech & Repairs at 23 High Street, Grays, RM17 6NB or call 07405070441. Open Mon–Sat 9am–9pm, Sun 10am–5pm.',
    'Mtech and Repairs contact, phone repair shop Grays address, RM17 6NB phone shop, 07405070441'
  );

  const location = useLocation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: location.state?.subject || 'General Enquiry',
    device: location.state?.device || '',
    message: '',
  });
  const [status, setStatus] = useState('idle');

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const { device, ...rest } = form;
      await sendContactMessage({
        ...rest,
        message: device ? `[Device: ${device}] ${form.message}` : form.message,
      });
      setStatus('sent');
      setForm({ name: '', email: '', phone: '', subject: 'General Enquiry', device: '', message: '' });
    } catch {
      setStatus('error');
    }
  };

  return (
    <>
      <section className="contact-compact-banner">
        <div className="container contact-compact-banner__inner">
          <div>
            <span className="contact-compact-banner__eyebrow">Contact</span>
            <h1 className="contact-compact-banner__title">Questions before you book? Ask away.</h1>
            <p className="contact-compact-banner__sub">
              We usually reply within a few hours during business hours.
            </p>
          </div>
          <Link to="/book" className="btn btn--gold contact-compact-banner__cta">
            Book a repair →
          </Link>
        </div>
      </section>

      <section className="section contact-page-section">
        <div className="container contact-grid">
          <form className="contact-form" onSubmit={handleSubmit}>
            <h2 className="contact-card-title">Send us a message</h2>
            <div className="form-row">
              <label>
                Name
                <input name="name" value={form.name} onChange={handleChange} required placeholder="Your full name" />
              </label>
              <label>
                Email
                <input type="email" name="email" value={form.email} onChange={handleChange} required placeholder="you@example.com" />
              </label>
            </div>
            <div className="form-row">
              <label>
                Phone (optional)
                <input name="phone" value={form.phone} onChange={handleChange} placeholder="07405 070441" />
              </label>
              <label>
                Subject
                <select name="subject" value={form.subject} onChange={handleChange}>
                  <option>General Enquiry</option>
                  <option>Repair Question</option>
                  <option>Buy &amp; Sell</option>
                  <option>Accessories</option>
                </select>
              </label>
            </div>
            <label>
              Device (optional)
              <input name="device" value={form.device} onChange={handleChange} placeholder="e.g. iPhone 14 Pro" />
            </label>
            <label>
              Message
              <textarea name="message" value={form.message} onChange={handleChange} required rows={5} placeholder="How can we help?" />
            </label>
            <button type="submit" className="btn btn--gold contact-submit-btn" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </button>
            {status === 'sent' && <p className="form-note form-note--ok">Message sent — we&apos;ll be in touch.</p>}
            {status === 'error' && <p className="form-note form-note--err">Couldn&apos;t send — please try again shortly.</p>}
          </form>

          <aside className="contact-aside">
            <h2 className="contact-card-title">Visit or reach us</h2>
            <div className="contact-aside__block">
              <p className="mono-tag">Email</p>
              <p>mtechandrepair@gmail.com</p>
            </div>
            <div className="contact-aside__block">
              <p className="mono-tag">Phone &amp; WhatsApp</p>
              <p>07405070441</p>
            </div>
            <div className="contact-aside__block">
              <p className="mono-tag">Address</p>
              <p>23 High Street, Grays, RM17 6NB, UK</p>
            </div>
            <div className="contact-aside__block">
              <p className="mono-tag">Hours</p>
              <p>Mon–Sat: 9am to 9pm</p>
              <p>Sun: 10am to 5pm</p>
            </div>
            <div className="contact-aside__map" aria-label="Shop location map">
              <iframe
                title="Mtech n repairs - 23 High Street, Grays, RM17 6NB, UK"
                src="https://maps.google.com/maps?q=23%20High%20Street%2C%20Grays%2C%20RM17%206NB%2C%20UK&t=&z=15&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="220"
                style={{ border: 0, display: 'block' }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
