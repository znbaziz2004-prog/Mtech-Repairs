import { useEffect, useMemo, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { createBooking, getDevices, getServices } from '../utils/api.js';
import { DEVICE_TYPES, getBrandsForDeviceType } from '../data/deviceCatalog.js';
import repairTypes from '../data/repairTypes.js';
import SearchableSelect from '../components/SearchableSelect.jsx';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import '../styles/forms.css';
import './Book.css';

export default function Book() {
  useDocumentMeta(
    'Book a Repair | Mtech & Repairs Grays',
    'Book your mobile phone, tablet, or laptop repair online at Mtech & Repairs, 23 High Street, Grays, RM17 6NB.',
    'book phone repair Grays, mobile repair booking RM17, iPhone repair appointment, same day screen repair Grays'
  );

  const location = useLocation();
  const prefillCategory = location.state?.deviceCategory || '';
  const prefillBrand = location.state?.brand || '';
  const prefillModel = location.state?.deviceModel || '';
  const prefillService = location.state?.service || '';

  const initialDeviceType = DEVICE_TYPES.includes(prefillCategory)
    ? prefillCategory
    : 'Mobile Phone';

  const initialRepair = repairTypes.find(
    (r) => r.label.toLowerCase() === String(prefillService).toLowerCase()
  );

  const [liveDevices, setLiveDevices] = useState([]);
  const [liveServices, setLiveServices] = useState([]);

  const [data, setData] = useState({
    deviceType: initialDeviceType,
    brand: prefillBrand || '',
    model: prefillModel || '',
    repairKey: initialRepair ? initialRepair.key : '',
    preferredDate: '',
    faultDescription: '',
    customerName: '',
    phone: '',
    email: '',
  });

  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');

  useEffect(() => {
    getDevices()
      .then((res) => {
        if (Array.isArray(res.data?.data)) setLiveDevices(res.data.data);
      })
      .catch(() => {});

    getServices()
      .then((res) => {
        if (Array.isArray(res.data?.data)) setLiveServices(res.data.data);
      })
      .catch(() => {});
  }, []);

  const brandEntries = useMemo(
    () => getBrandsForDeviceType(data.deviceType, liveDevices),
    [data.deviceType, liveDevices]
  );

  const availableBrands = useMemo(
    () => brandEntries.map((b) => b.brand),
    [brandEntries]
  );

  const availableModels = useMemo(() => {
    if (!data.brand) return ['Model not listed', 'Other or not sure'];
    const found = brandEntries.find((b) => b.brand === data.brand);
    return found ? found.models : ['Model not listed', 'Other or not sure'];
  }, [brandEntries, data.brand]);

  const repairOptions = useMemo(() => {
    const map = new Map();
    repairTypes.forEach((r) => {
      map.set(r.key, { ...r });
    });
    liveServices.forEach((s) => {
      const existing = Array.from(map.values()).find(
        (r) => r.label.toLowerCase() === String(s.title).toLowerCase()
      );
      if (existing && s.priceFrom) {
        existing.priceFrom = Number(s.priceFrom);
      } else if (!existing) {
        map.set(`svc-${s.id}`, {
          key: `svc-${s.id}`,
          label: s.title,
          priceFrom: s.priceFrom ? Number(s.priceFrom) : null,
          priceTo: null,
          time: s.estTime || 'Varies',
          warranty: 'Confirmed on inspection',
        });
      }
    });
    return Array.from(map.values());
  }, [liveServices]);

  const activeRepair = repairOptions.find((r) => r.key === data.repairKey);

  const matchedLiveDevice = useMemo(
    () =>
      liveDevices.find(
        (d) =>
          d.name.toLowerCase() === data.model.toLowerCase() &&
          d.brand.toLowerCase() === data.brand.toLowerCase()
      ),
    [liveDevices, data.model, data.brand]
  );

  const estimateInfo = useMemo(() => {
    if (!activeRepair) return null;

    const isUnlistedModel =
      !data.model ||
      data.model === 'Model not listed' ||
      data.model === 'Other or not sure';

    if (activeRepair.key === 'other' || isUnlistedModel) {
      return { assessmentRequired: true, label: activeRepair.label };
    }

    const overridePrice = matchedLiveDevice?.repairPrices?.[activeRepair.key];
    if (overridePrice !== undefined && overridePrice !== '' && Number(overridePrice) > 0) {
      return {
        assessmentRequired: false,
        label: activeRepair.label,
        priceText: `£${Number(overridePrice).toFixed(0)}`,
        estimatedPrice: Number(overridePrice),
      };
    }

    if (activeRepair.priceFrom) {
      const priceText = activeRepair.priceTo
        ? `£${activeRepair.priceFrom}–£${activeRepair.priceTo}`
        : `From £${activeRepair.priceFrom}`;
      return {
        assessmentRequired: false,
        label: activeRepair.label,
        priceText,
        estimatedPrice: activeRepair.priceFrom,
      };
    }

    return { assessmentRequired: true, label: activeRepair.label };
  }, [activeRepair, data.model, matchedLiveDevice]);

  const isValidUKPhone = (phone) => {
    const cleaned = phone.replace(/[\s()-]/g, '');
    return /^(?:(?:\+44)|0)(?:7\d{9}|[12358]\d{8,9})$/.test(cleaned);
  };

  const handleDeviceTypeChange = (deviceType) => {
    setData((prev) => ({
      ...prev,
      deviceType,
      brand: '',
      model: '',
    }));
  };

  const handleBrandChange = (brand) => {
    setData((prev) => ({
      ...prev,
      brand,
      model: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!data.deviceType || !data.brand || !data.model || !data.repairKey) {
      setError('Please select your device type, brand, model, and repair type.');
      return;
    }

    if (!data.customerName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!isValidUKPhone(data.phone.trim())) {
      setError('Please enter a valid UK phone number, e.g. 07123 456789 or +44 7123 456789.');
      return;
    }

    setStatus('sending');
    const ref = `MTR-${Date.now().toString(36).toUpperCase()}`;

    try {
      await createBooking({
        customerName: data.customerName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        deviceType: data.deviceType,
        brand: data.brand,
        deviceCategory: `${data.deviceType} — ${data.brand}`,
        deviceModel: data.model,
        repairType: activeRepair?.label || 'Repair',
        estimatedPrice: estimateInfo?.estimatedPrice ?? null,
        issue: `${activeRepair?.label || 'Repair'}${
          data.faultDescription.trim() ? ` — ${data.faultDescription.trim()}` : ''
        }`,
        preferredDate: data.preferredDate || null,
        notes: data.faultDescription.trim(),
      });
      setReference(ref);
      setStatus('sent');
    } catch (err) {
      setStatus('error');
      setError(
        err?.response?.data?.message ||
          "Couldn't submit your booking right now — please try again or contact us directly."
      );
    }
  };

  return (
    <section className="section book-page-wrap">
      <div className="container">
        <div className="book-top-bar">
          <div>
            <h1 className="book-top-bar__title">Book your repair</h1>
            <p className="book-top-bar__sub">
              Select your device and tell us what needs fixing.
            </p>
          </div>
          <div className="book-top-bar__icon" aria-hidden="true">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="2" width="12" height="20" rx="2.5" />
              <line x1="11" y1="18.5" x2="13" y2="18.5" />
            </svg>
          </div>
        </div>

        {status === 'sent' ? (
          <div className="book-compact-card confirmed-card">
            <div className="confirmed-card__badge">✓</div>
            <h2>Booking received</h2>
            <p className="confirmed-card__ref">
              Reference: <strong className="mono-tag">{reference}</strong>
            </p>
            <p>
              Thanks, {data.customerName}. We&apos;ve logged your {data.brand} {data.model} (
              {activeRepair?.label}) and will confirm shortly.
            </p>
            <div className="confirmed-card__actions">
              <button
                type="button"
                className="btn btn--gold"
                onClick={() => {
                  setStatus('idle');
                  setData({
                    deviceType: 'Mobile Phone',
                    brand: '',
                    model: '',
                    repairKey: '',
                    preferredDate: '',
                    faultDescription: '',
                    customerName: '',
                    phone: '',
                    email: '',
                  });
                }}
              >
                Book another repair
              </button>
              <Link to="/" className="btn btn--ghost">
                Back to home
              </Link>
            </div>
          </div>
        ) : (
          <form className="book-layout" onSubmit={handleSubmit}>
            {/* Left column: 3 numbered sections */}
            <div className="book-main-col">
              {/* 1. Your device */}
              <div className="book-section-block">
                <h2 className="book-step-heading">
                  <span className="book-step-num">1</span>
                  Your device
                </h2>
                <div className="book-grid-3">
                  <label className="book-field">
                    <span>Device type</span>
                    <select
                      value={data.deviceType}
                      onChange={(e) => handleDeviceTypeChange(e.target.value)}
                      required
                    >
                      {DEVICE_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="book-field">
                    <span>Brand</span>
                    <select
                      value={data.brand}
                      onChange={(e) => handleBrandChange(e.target.value)}
                      required
                    >
                      <option value="">Select brand</option>
                      {availableBrands.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="book-field">
                    <span>Model</span>
                    <SearchableSelect
                      options={availableModels}
                      value={data.model}
                      onChange={(val) => setData((prev) => ({ ...prev, model: val }))}
                      placeholder={data.brand ? 'Select model' : 'Select brand first'}
                      searchPlaceholder="Search model"
                      disabled={!data.brand}
                    />
                  </div>
                </div>
              </div>

              {/* 2. Repair details */}
              <div className="book-section-block">
                <h2 className="book-step-heading">
                  <span className="book-step-num">2</span>
                  Repair details
                </h2>
                <label className="book-field">
                  <span>Repair type</span>
                  <select
                    value={data.repairKey}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, repairKey: e.target.value }))
                    }
                    required
                  >
                    <option value="">Select repair type</option>
                    {repairOptions.map((r) => (
                      <option key={r.key} value={r.key}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="book-field" style={{ marginTop: 12 }}>
                  <span>Notes (optional)</span>
                  <textarea
                    rows={2}
                    value={data.faultDescription}
                    onChange={(e) =>
                      setData((prev) => ({ ...prev, faultDescription: e.target.value }))
                    }
                    placeholder="Tell us about the issue (e.g. cracked screen, not turning on, etc.)"
                  />
                </label>
              </div>

              {/* 3. Your details */}
              <div className="book-section-block book-section-block--last">
                <h2 className="book-step-heading">
                  <span className="book-step-num">3</span>
                  Your details
                </h2>
                <div className="book-grid-2">
                  <label className="book-field">
                    <span>Name</span>
                    <input
                      type="text"
                      required
                      value={data.customerName}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, customerName: e.target.value }))
                      }
                      placeholder="Your full name"
                    />
                  </label>

                  <label className="book-field">
                    <span>Phone number</span>
                    <input
                      type="tel"
                      required
                      value={data.phone}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="e.g. 07123 456789"
                    />
                  </label>

                  <label className="book-field">
                    <span>Email (optional)</span>
                    <input
                      type="email"
                      value={data.email}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, email: e.target.value }))
                      }
                      placeholder="e.g. name@email.com"
                    />
                  </label>

                  <label className="book-field">
                    <span>Preferred date</span>
                    <input
                      type="date"
                      value={data.preferredDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, preferredDate: e.target.value }))
                      }
                    />
                  </label>
                </div>

                {error && <p className="form-note form-note--err" style={{ marginTop: 12 }}>{error}</p>}

                <div className="book-urgent-box">
                  <div>
                    <strong>Need an urgent fix?</strong>
                    <p>
                      Come straight to our shop at <strong>23 High Street, Grays, RM17 6NB</strong> or message us now.
                    </p>
                  </div>
                  <Link to="/contact" className="btn btn--gold book-urgent-btn">
                    Contact us →
                  </Link>
                </div>
              </div>
            </div>

            {/* Right column: Booking summary card */}
            <aside className="book-summary-col">
              <div className="book-summary-card">
                <h3 className="book-summary-card__title">Booking summary</h3>

                <div className="book-summary-row">
                  <span className="book-summary-row__icon">📱</span>
                  <div>
                    <small>Device</small>
                    <strong>
                      {data.model
                        ? `${data.brand ? data.brand + ' ' : ''}${data.model}`
                        : data.brand || 'Not selected yet'}
                    </strong>
                  </div>
                </div>

                <div className="book-summary-row">
                  <span className="book-summary-row__icon">🔧</span>
                  <div>
                    <small>Service</small>
                    <strong>{activeRepair ? activeRepair.label : 'Not selected yet'}</strong>
                  </div>
                </div>

                <div className="book-summary-row">
                  <span className="book-summary-row__icon">ⓘ</span>
                  <div>
                    <small>Estimate</small>
                    <strong>
                      {estimateInfo
                        ? estimateInfo.assessmentRequired
                          ? 'Assessment required'
                          : estimateInfo.priceText
                        : 'Estimate confirmed after assessment'}
                    </strong>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn--gold book-summary-submit"
                  disabled={status === 'sending'}
                >
                  {status === 'sending' ? 'Submitting…' : 'Book repair'}
                </button>
              </div>
            </aside>
          </form>
        )}
      </div>
    </section>
  );
}
