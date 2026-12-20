import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import api, { getDevices, getImageUrl, getProducts, submitSellRequest } from '../utils/api.js';
import { products as fallbackProducts } from '../data/fallback.js';
import { DEVICE_TYPES, getBrandsForDeviceType } from '../data/deviceCatalog.js';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import './BuySell.css';

const conditions = ['All', 'New', 'Used', 'Refurbished'];

const FAULT_OPTIONS = [
  'Cracked screen / glass',
  'Touch / display issue',
  'Battery drains fast',
  'Charging port issue',
  'Camera fault',
  'Speaker / mic issue',
  'Back glass cracked',
  'Water / liquid damage',
  'Face ID / fingerprint fault',
];

const INITIAL_SELL_FORM = {
  // 1. Device details
  deviceType: 'Mobile Phone',
  brand: '',
  model: '',
  storage: '',
  color: '',
  network: 'Unlocked',
  // 2. Device condition
  deadPhone: false,
  cosmeticCondition: 'Good',
  workingCondition: 'Fully working',
  screenCondition: 'No cracks or scratches',
  batteryCondition: 'Good',
  batteryHealthPct: '',
  accountLockStatus: 'Signed out / No lock',
  previousRepairs: 'No',
  faults: [],
  // 3. Photos and your offer
  photos: [],
  expectedPrice: '',
  accessoriesIncluded: '',
  notes: '',
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  ownershipConfirmed: false,
};

export default function BuySell() {
  const navigate = useNavigate();
  useDocumentMeta(
    'Buy & Sell | Mtech n repairs',
    'Buy new, used, and refurbished mobile devices, or sell your old device to Mtech n repairs for a fair valuation.'
  );

  const [products, setProducts] = useState(fallbackProducts);
  const [liveDevices, setLiveDevices] = useState([]);
  const [filter, setFilter] = useState('All');

  const [form, setForm] = useState(INITIAL_SELL_FORM);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [status, setStatus] = useState('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    getProducts()
      .then((res) => {
        if (active && res.data?.data?.length) setProducts(res.data.data);
      })
      .catch(() => {});

    getDevices()
      .then((res) => {
        if (active && Array.isArray(res.data?.data)) setLiveDevices(res.data.data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const visible = filter === 'All' ? products : products.filter((p) => p.condition === filter);

  const brandEntries = useMemo(
    () => getBrandsForDeviceType(form.deviceType, liveDevices),
    [form.deviceType, liveDevices]
  );
  const availableBrands = useMemo(() => brandEntries.map((b) => b.brand), [brandEntries]);
  const availableModels = useMemo(() => {
    if (!form.brand) return ['Model not listed', 'Other or not sure'];
    const found = brandEntries.find((b) => b.brand === form.brand);
    return found ? found.models : ['Model not listed', 'Other or not sure'];
  }, [brandEntries, form.brand]);

  const setField = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const handleDeadPhoneToggle = (checked) => {
    if (checked) {
      setForm((prev) => ({
        ...prev,
        deadPhone: true,
        cosmeticCondition: 'Not applicable',
        workingCondition: 'Not applicable',
        screenCondition: 'Not applicable',
        batteryCondition: 'Not applicable',
        batteryHealthPct: '',
        faults: [],
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        deadPhone: false,
        cosmeticCondition: 'Good',
        workingCondition: 'Fully working',
        screenCondition: 'No cracks or scratches',
        batteryCondition: 'Good',
      }));
    }
  };

  const toggleFault = (fault) => {
    setForm((prev) => {
      const exists = prev.faults.includes(fault);
      return {
        ...prev,
        faults: exists ? prev.faults.filter((f) => f !== fault) : [...prev.faults, fault],
      };
    });
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remainingSlots = 5 - form.photos.length;
    const toUpload = files.slice(0, remainingSlots);
    if (!toUpload.length) return;

    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const uploadedUrls = [];
      for (const file of toUpload) {
        const fd = new FormData();
        fd.append('image', file);
        const res = await api.post('/upload', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.url) uploadedUrls.push(res.data.url);
      }
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos, ...uploadedUrls].slice(0, 5),
      }));
    } catch {
      setErrorMsg('Could not upload one or more photos. Please try again.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const removePhoto = (idx) => {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.brand || !form.model) {
      setErrorMsg('Please select your device brand and model.');
      return;
    }

    if (!form.customerName.trim() || !form.customerPhone.trim()) {
      setErrorMsg('Please enter your name and phone number.');
      return;
    }

    if (!form.ownershipConfirmed) {
      setErrorMsg('Please confirm that you are the legal owner of this device.');
      return;
    }

    setStatus('sending');
    const mappedCondition =
      form.cosmeticCondition === 'Brand new / Sealed' ? 'New' : 'Used';

    try {
      await submitSellRequest({
        name: form.model,
        brand: form.brand,
        condition: mappedCondition,
        storage: form.storage,
        color: form.color,
        description: form.notes,
        image: form.photos[0] || '',
        sellDetails: {
          deviceType: form.deviceType,
          network: form.network,
          deadPhone: form.deadPhone,
          cosmeticCondition: form.deadPhone ? 'Not applicable (Dead phone)' : form.cosmeticCondition,
          workingCondition: form.deadPhone ? 'Does not switch on' : form.workingCondition,
          screenCondition: form.deadPhone ? 'Not applicable' : form.screenCondition,
          batteryCondition: form.deadPhone ? 'Not applicable' : form.batteryCondition,
          batteryHealthPct: form.deadPhone ? '' : form.batteryHealthPct,
          accountLockStatus: form.accountLockStatus,
          previousRepairs: form.previousRepairs,
          faults: form.deadPhone ? [] : form.faults,
          photos: form.photos,
          expectedPrice: form.expectedPrice ? Number(form.expectedPrice) : null,
          accessoriesIncluded: form.accessoriesIncluded,
          notes: form.notes,
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim(),
          customerEmail: form.customerEmail.trim(),
          ownershipConfirmed: form.ownershipConfirmed,
        },
      });
      setStatus('sent');
      setForm(INITIAL_SELL_FORM);
    } catch {
      setStatus('error');
      setErrorMsg("Couldn't send your quote request right now — please try again.");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Buy & sell mobiles"
        title="New, used, and refurbished devices — bought and sold fairly."
        subtitle="Browse devices ready to go, or get a quote for the one you want to sell."
      />

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="mono-tag">Available now</p>
            <h2 className="section-title">Devices in stock</h2>
          </div>

          <div className="filter-row">
            {conditions.map((c) => (
              <button
                key={c}
                className={`filter-pill ${filter === c ? 'is-active' : ''}`}
                onClick={() => setFilter(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="product-grid">
            {visible.map((p) => (
              <div className="product-card" key={p.id || p.name + p.condition}>
                {p.image && (
                  <div className="product-card__image">
                    <img src={getImageUrl(p.image)} alt={p.name} />
                  </div>
                )}

                <div className="product-card__top">
                  <span className="product-card__condition">{p.condition}</span>
                  <span className="mono-tag">£{p.price}</span>
                </div>

                <h3 className="product-card__name">{p.name}</h3>

                <p className="product-card__specs">
                  {p.storage} {p.storage && p.color && '·'} {p.color}
                </p>

                <button
                  className="btn btn--ghost product-card__btn"
                  onClick={() => navigate(`/buy-sell/${p.id}`)}
                >
                  View device
                </button>
              </div>
            ))}
            {visible.length === 0 && (
              <p className="product-empty">No devices match that filter right now.</p>
            )}
          </div>
        </div>
      </section>

      <section className="section-tight sell-section" id="sell-device">
        <div className="container">
          <div className="sell-header-center">
            <p className="mono-tag">Sell to us</p>
            <h2 className="section-title">Sell your device</h2>
          </div>

          <form className="sell-three-col" onSubmit={handleSubmit}>
            {/* Column 1: Device details */}
            <div className="sell-col-card">
              <h3 className="sell-col-heading">
                <span className="sell-col-num">1</span>
                Device details
              </h3>

              <label className="sell-col-field">
                <span>Device type</span>
                <select
                  value={form.deviceType}
                  onChange={(e) =>
                    setField({ deviceType: e.target.value, brand: '', model: '' })
                  }
                >
                  {DEVICE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="sell-col-field">
                <span>Brand *</span>
                <select
                  value={form.brand}
                  onChange={(e) => setField({ brand: e.target.value, model: '' })}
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

              <div className="sell-col-field">
                <span>Model *</span>
                <SearchableSelect
                  options={availableModels}
                  value={form.model}
                  onChange={(val) => setField({ model: val })}
                  placeholder={form.brand ? 'Select model' : 'Select brand first'}
                  searchPlaceholder="Search model..."
                  disabled={!form.brand}
                />
              </div>

              <label className="sell-col-field">
                <span>Storage</span>
                <select
                  value={form.storage}
                  onChange={(e) => setField({ storage: e.target.value })}
                >
                  <option value="">Select storage</option>
                  <option value="64GB">64GB</option>
                  <option value="128GB">128GB</option>
                  <option value="256GB">256GB</option>
                  <option value="512GB">512GB</option>
                  <option value="1TB">1TB</option>
                  <option value="Not sure">Not sure</option>
                </select>
              </label>

              <label className="sell-col-field">
                <span>Colour</span>
                <select
                  value={form.color}
                  onChange={(e) => setField({ color: e.target.value })}
                >
                  <option value="">Select colour</option>
                  <option value="Black / Midnight">Black / Midnight</option>
                  <option value="White / Starlight">White / Starlight</option>
                  <option value="Silver">Silver</option>
                  <option value="Space Grey / Graphite">Space Grey / Graphite</option>
                  <option value="Titanium">Titanium</option>
                  <option value="Blue">Blue</option>
                  <option value="Gold">Gold</option>
                  <option value="Green">Green</option>
                  <option value="Purple">Purple</option>
                  <option value="Red">Red</option>
                  <option value="Other / Not sure">Other / Not sure</option>
                </select>
              </label>

              <label className="sell-col-field">
                <span>Network</span>
                <select
                  value={form.network}
                  onChange={(e) => setField({ network: e.target.value })}
                >
                  <option value="Unlocked">Unlocked</option>
                  <option value="EE">EE</option>
                  <option value="O2">O2</option>
                  <option value="Vodafone">Vodafone</option>
                  <option value="Three">Three</option>
                  <option value="Not sure">Not sure</option>
                </select>
              </label>
            </div>

            {/* Column 2: Device condition */}
            <div className="sell-col-card">
              <h3 className="sell-col-heading">
                <span className="sell-col-num">2</span>
                Device condition
              </h3>

              <label className="sell-dead-box">
                <input
                  type="checkbox"
                  checked={form.deadPhone}
                  onChange={(e) => handleDeadPhoneToggle(e.target.checked)}
                />
                <div>
                  <strong>Dead phone / Does not switch on</strong>
                  <span>Tick this if your phone does not power on.</span>
                </div>
              </label>

              <label className="sell-col-field">
                <span>Cosmetic condition</span>
                <select
                  value={form.cosmeticCondition}
                  disabled={form.deadPhone}
                  onChange={(e) => setField({ cosmeticCondition: e.target.value })}
                >
                  {form.deadPhone && <option value="Not applicable">Not applicable</option>}
                  <option value="Brand new / Sealed">Brand new / Sealed</option>
                  <option value="Mint / Like new">Mint / Like new</option>
                  <option value="Good">Good (light marks)</option>
                  <option value="Fair">Fair (visible wear)</option>
                  <option value="Poor / Damaged">Poor / Damaged</option>
                </select>
              </label>

              <label className="sell-col-field">
                <span>Working condition</span>
                <select
                  value={form.workingCondition}
                  disabled={form.deadPhone}
                  onChange={(e) => setField({ workingCondition: e.target.value })}
                >
                  {form.deadPhone && <option value="Not applicable">Not applicable</option>}
                  <option value="Fully working">Fully working</option>
                  <option value="Minor fault">Minor fault</option>
                  <option value="Major fault">Major fault</option>
                  <option value="Not sure">Not sure</option>
                </select>
              </label>

              <label className="sell-col-field">
                <span>Screen condition</span>
                <select
                  value={form.screenCondition}
                  disabled={form.deadPhone}
                  onChange={(e) => setField({ screenCondition: e.target.value })}
                >
                  {form.deadPhone && <option value="Not applicable">Not applicable</option>}
                  <option value="No cracks or scratches">No cracks or scratches</option>
                  <option value="Light scratches">Light scratches</option>
                  <option value="Cracked glass (display works)">Cracked glass (display works)</option>
                  <option value="Dead pixels / lines / black screen">Dead pixels / lines / black screen</option>
                  <option value="Not sure">Not sure</option>
                </select>
              </label>

              <label className="sell-col-field">
                <span>Battery condition</span>
                <select
                  value={form.batteryCondition}
                  disabled={form.deadPhone}
                  onChange={(e) => setField({ batteryCondition: e.target.value })}
                >
                  {form.deadPhone && <option value="Not applicable">Not applicable</option>}
                  <option value="Good">Good</option>
                  <option value="Drains quickly">Drains quickly</option>
                  <option value="Service message shown">Service message shown</option>
                  <option value="Not sure">Not sure</option>
                </select>
              </label>

              <label className="sell-col-field">
                <span>Battery health (optional)</span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  disabled={form.deadPhone}
                  value={form.batteryHealthPct}
                  onChange={(e) => setField({ batteryHealthPct: e.target.value })}
                  placeholder={form.deadPhone ? 'Not applicable' : 'e.g. 88%'}
                />
              </label>

              {form.deadPhone ? (
                <div className="sell-dead-notice">
                  Dead phone selected: other condition answers are cleared and disabled.
                </div>
              ) : (
                <>
                  <label className="sell-col-field">
                    <span>Account lock status</span>
                    <select
                      value={form.accountLockStatus}
                      onChange={(e) => setField({ accountLockStatus: e.target.value })}
                    >
                      <option value="Signed out / No lock">Signed out / No lock</option>
                      <option value="Can sign out before sale">Can sign out before sale</option>
                      <option value="Locked / Unknown">Locked / Unknown</option>
                      <option value="Not sure">Not sure</option>
                    </select>
                  </label>

                  <details className="sell-faults-details">
                    <summary>Select any faults (optional)</summary>
                    <div className="sell-faults-grid" style={{ marginTop: 8 }}>
                      {FAULT_OPTIONS.map((fault) => (
                        <label key={fault} className="sell-fault-check">
                          <input
                            type="checkbox"
                            checked={form.faults.includes(fault)}
                            onChange={() => toggleFault(fault)}
                          />
                          <span>{fault}</span>
                        </label>
                      ))}
                    </div>
                  </details>
                </>
              )}
            </div>

            {/* Column 3: Photos and your offer */}
            <div className="sell-col-card">
              <h3 className="sell-col-heading">
                <span className="sell-col-num">3</span>
                Photos and your offer
              </h3>

              <label className="sell-upload-drop">
                <span>{uploadingPhoto ? 'Uploading photos...' : 'Upload device photos (up to 5)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingPhoto || form.photos.length >= 5}
                  onChange={handlePhotoUpload}
                />
              </label>

              {form.photos.length > 0 && (
                <div className="sell-photo-previews">
                  {form.photos.map((url, idx) => (
                    <div className="sell-photo-item" key={`${url}-${idx}`}>
                      <img src={getImageUrl(url)} alt={`Upload ${idx + 1}`} />
                      <button
                        type="button"
                        className="sell-photo-remove"
                        onClick={() => removePhoto(idx)}
                        title="Remove photo"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="sell-col-field">
                <span>Your expected price (£)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.expectedPrice}
                  onChange={(e) => setField({ expectedPrice: e.target.value })}
                  placeholder="e.g. 150.00"
                />
                <small className="sell-col-hint">Optional. Tell us the price you have in mind.</small>
              </label>

              <label className="sell-col-field">
                <span>Name *</span>
                <input
                  required
                  value={form.customerName}
                  onChange={(e) => setField({ customerName: e.target.value })}
                  placeholder="Your full name"
                />
              </label>

              <label className="sell-col-field">
                <span>Phone number *</span>
                <input
                  required
                  type="tel"
                  value={form.customerPhone}
                  onChange={(e) => setField({ customerPhone: e.target.value })}
                  placeholder="e.g. 07123 456789"
                />
              </label>

              <label className="sell-col-field">
                <span>Email (optional)</span>
                <input
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setField({ customerEmail: e.target.value })}
                  placeholder="e.g. name@email.com"
                />
              </label>

              <label className="sell-ownership-check">
                <input
                  type="checkbox"
                  checked={form.ownershipConfirmed}
                  onChange={(e) => setField({ ownershipConfirmed: e.target.checked })}
                />
                <span>
                  I confirm I am the legal owner of this device. (Never share passwords or passcodes.)
                </span>
              </label>

              <button
                type="submit"
                className="btn btn--gold sell-quote-submit"
                disabled={status === 'sending'}
              >
                {status === 'sending' ? 'Sending…' : 'Request a quote'}
              </button>

              <p className="sell-inspection-footer">Final offer confirmed after inspection.</p>

              {errorMsg && <p className="form-note form-note--err">{errorMsg}</p>}
              {status === 'sent' && (
                <p className="form-note form-note--ok">
                  Quote request received! Final offer confirmed after inspection.
                </p>
              )}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
