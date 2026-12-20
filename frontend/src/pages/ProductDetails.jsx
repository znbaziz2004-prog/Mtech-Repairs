import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getProducts, getImageUrl } from '../utils/api.js';
import { products as fallbackProducts } from '../data/fallback.js';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import { useCart } from '../components/CartContext';
import './ProductDetails.css';

export default function ProductDetails() {
  const { addToCart } = useCart();
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [selectedStorage, setSelectedStorage] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [openAccordion, setOpenAccordion] = useState('specifications');

  useDocumentMeta(
    product ? `${product.name} | Mtech n repairs` : 'Product Details | Mtech n repairs',
    product
      ? `View details and enquire about ${product.name}.`
      : 'View product details at Mtech n repairs.'
  );

  useEffect(() => {
    getProducts()
      .then((res) => {
        const apiProducts = res.data?.data || [];
        const found = apiProducts.find((p) => String(p.id) === String(id));
        if (found) {
          setProduct(found);
          return;
        }
        const fallback = fallbackProducts.find((p) => String(p.id) === String(id));
        setProduct(fallback || null);
      })
      .catch(() => {
        const fallback = fallbackProducts.find((p) => String(p.id) === String(id));
        setProduct(fallback || null);
      });
  }, [id]);

  const variants = useMemo(() => {
    if (!product || !Array.isArray(product.variants)) return [];
    return product.variants;
  }, [product]);

  const storageOptions = useMemo(() => {
    const set = new Set();
    if (product?.storage) set.add(product.storage);
    variants.forEach((v) => v.storage && set.add(v.storage));
    if (set.size === 0) set.add('Standard');
    return Array.from(set);
  }, [product, variants]);

  const colorOptions = useMemo(() => {
    const set = new Set();
    if (product?.color) set.add(product.color);
    variants.forEach((v) => v.color && set.add(v.color));
    if (set.size === 0) set.add('Standard');
    return Array.from(set);
  }, [product, variants]);

  const conditionOptions = useMemo(() => {
    const set = new Set();
    if (product?.condition) set.add(product.condition);
    variants.forEach((v) => v.condition && set.add(v.condition));
    if (set.size === 0) set.add('Refurbished');
    return Array.from(set);
  }, [product, variants]);

  useEffect(() => {
    if (!product) return;
    setSelectedStorage(storageOptions[0] || '');
    setSelectedColor(colorOptions[0] || '');
    setSelectedCondition(conditionOptions[0] || '');
    setActivePhotoIndex(0);
  }, [product, storageOptions, colorOptions, conditionOptions]);

  const activeVariant = useMemo(() => {
    if (!variants.length) return null;
    return (
      variants.find(
        (v) =>
          (!selectedStorage || !v.storage || v.storage === selectedStorage) &&
          (!selectedColor || !v.color || v.color === selectedColor) &&
          (!selectedCondition || !v.condition || v.condition === selectedCondition)
      ) ||
      variants.find(
        (v) =>
          (!selectedStorage || v.storage === selectedStorage) &&
          (!selectedColor || v.color === selectedColor)
      ) ||
      variants[0]
    );
  }, [variants, selectedStorage, selectedColor, selectedCondition]);

  const currentPrice = activeVariant?.price ?? product?.price ?? 0;
  const currentStock =
    activeVariant?.stock !== undefined
      ? Number(activeVariant.stock)
      : product?.stock !== undefined
        ? Number(product.stock)
        : 1;
  const isOutOfStock = currentStock <= 0;

  const currentBattery = activeVariant?.batteryHealth || product?.batteryHealth || '';
  const currentNetwork = activeVariant?.networkStatus || product?.networkStatus || '';
  const currentWarranty = activeVariant?.warranty || product?.warranty || '';
  const currentMarks = activeVariant?.visibleMarks || product?.visibleMarks || '';

  const photos = useMemo(() => {
    const list = [];
    if (activeVariant?.image) list.push(activeVariant.image);
    if (product?.image && !list.includes(product.image)) list.push(product.image);
    if (Array.isArray(product?.galleryImages)) {
      product.galleryImages.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list;
  }, [product, activeVariant]);

  useEffect(() => {
    setActivePhotoIndex(0);
  }, [activeVariant]);

  if (!product) {
    return (
      <section className="section product-details-section">
        <div className="container">
          <div className="product-details-not-found">
            <h2>Product not found</h2>
            <p>This device is no longer available.</p>
            <button className="btn btn--gold" onClick={() => navigate('/buy-sell')}>
              Back to Buy &amp; Sell
            </button>
          </div>
        </div>
      </section>
    );
  }

  const activeImage = photos[activePhotoIndex] || '';

  const handleAdd = (goToCheckout = false) => {
    if (isOutOfStock) return;
    addToCart({
      ...product,
      price: Number(currentPrice),
      stock: currentStock,
      storage: selectedStorage || product.storage,
      color: selectedColor || product.color,
      condition: selectedCondition || product.condition,
      image: activeImage || product.image,
      variantId: activeVariant?.id || undefined,
      itemType: 'product',
    });
    navigate(goToCheckout ? '/checkout' : '/cart');
  };

  const specsEntries =
    product.specifications && typeof product.specifications === 'object'
      ? Object.entries(product.specifications).filter(([, v]) => v)
      : [];

  const accordions = [
    {
      key: 'specifications',
      title: 'Specifications',
      content:
        specsEntries.length > 0 ? (
          <ul className="pd-spec-list">
            {specsEntries.map(([k, v]) => (
              <li key={k}>
                <span>{k}:</span> <strong>{v}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            {product.brand} {product.name}
            {selectedStorage ? ` · ${selectedStorage}` : ''}
            {selectedColor ? ` · ${selectedColor}` : ''}
            {currentNetwork ? ` · ${currentNetwork}` : ''}.
          </p>
        ),
    },
    {
      key: 'testing',
      title: 'Testing & Quality Checks',
      content: (
        <p>
          {product.testingResults ||
            'Every device undergoes multi-point hardware, display, battery, speaker, microphone, and connectivity testing by our technicians.'}
        </p>
      ),
    },
    {
      key: 'history',
      title: 'Known Repair History',
      content: (
        <p>
          {product.knownRepairHistory ||
            'No undisclosed repairs recorded. Any replaced components are tested and covered under our warranty.'}
        </p>
      ),
    },
    {
      key: 'included',
      title: 'Included Items',
      content: (
        <p>
          {product.includedItems ||
            'Device handset and charging cable (unless stated otherwise in description).'}
        </p>
      ),
    },
    {
      key: 'returns',
      title: 'Delivery, Collection & Returns',
      content: (
        <p>
          Free in-store collection or tracked UK delivery. {currentWarranty ? `Includes ${currentWarranty} warranty.` : 'Covered by our shop warranty.'} 14-day return window for unused/faulty items in original condition.
        </p>
      ),
    },
  ];

  return (
    <section className="section product-details-section">
      <div className="container">
        <button className="product-details-back" onClick={() => navigate('/buy-sell')}>
          ← Back to Buy &amp; Sell
        </button>

        <div className="product-details">
          {/* Gallery + Zoom */}
          <div className="pd-gallery">
            <div
              className={`product-details-image ${zoomed ? 'is-zoomed' : ''}`}
              onClick={() => activeImage && setZoomed((z) => !z)}
              title={activeImage ? 'Click to toggle zoom' : undefined}
            >
              {activeImage ? (
                <img src={getImageUrl(activeImage)} alt={product.name} />
              ) : (
                <div className="product-details-no-image">No image available</div>
              )}
              {activeImage && (
                <span className="pd-zoom-hint">{zoomed ? 'Click to reset' : 'Click to zoom'}</span>
              )}
            </div>

            {photos.length > 1 && (
              <div className="pd-thumbs">
                {photos.map((src, idx) => (
                  <button
                    type="button"
                    key={`${src}-${idx}`}
                    className={`pd-thumb ${idx === activePhotoIndex ? 'is-active' : ''}`}
                    onClick={() => {
                      setActivePhotoIndex(idx);
                      setZoomed(false);
                    }}
                  >
                    <img src={getImageUrl(src)} alt={`${product.name} view ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right column */}
          <div className="product-details-content">
            <span className="product-details-condition">
              {selectedCondition || product.condition}
            </span>

            <h1>{product.name}</h1>

            <div className="product-details-price">£{Number(currentPrice).toFixed(2)}</div>

            {/* Option selectors */}
            {(storageOptions.length > 0 || colorOptions.length > 0 || conditionOptions.length > 0) && (
              <div className="pd-options-grid">
                {storageOptions.length > 0 && (
                  <label className="pd-option">
                    <span>Storage</span>
                    <select
                      value={selectedStorage}
                      onChange={(e) => setSelectedStorage(e.target.value)}
                    >
                      {storageOptions.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {colorOptions.length > 0 && (
                  <label className="pd-option">
                    <span>Colour</span>
                    <select
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                    >
                      {colorOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {conditionOptions.length > 0 && (
                  <label className="pd-option">
                    <span>Condition</span>
                    <select
                      value={selectedCondition}
                      onChange={(e) => setSelectedCondition(e.target.value)}
                    >
                      {conditionOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}

            {/* Key details: Battery, Network, Warranty, Availability */}
            <div className="product-details-info">
              <div>
                <span>Battery Health</span>
                <strong>{currentBattery || 'Tested & verified'}</strong>
              </div>
              <div>
                <span>Network</span>
                <strong>{currentNetwork || 'Unlocked'}</strong>
              </div>
              <div>
                <span>Warranty</span>
                <strong>{currentWarranty || 'Shop warranty'}</strong>
              </div>
              <div>
                <span>Availability</span>
                <strong className={isOutOfStock ? 'pd-out-of-stock' : ''}>
                  {isOutOfStock ? 'Out of stock' : 'In stock'}
                </strong>
              </div>
            </div>

            {currentMarks && (
              <div className="pd-marks-note">
                <strong>Visible marks:</strong> {currentMarks}
              </div>
            )}

            {product.description && (
              <div className="product-details-description">
                <h3>Description</h3>
                <p>{product.description}</p>
              </div>
            )}

            <div className="pd-delivery-strip">
              <span>🚚 Tracked UK Delivery</span>
              <span>🏪 Free Shop Collection</span>
            </div>

            <div className="product-details-actions">
              <button
                className="btn btn--gold"
                disabled={isOutOfStock}
                onClick={() => handleAdd(false)}
              >
                {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
              </button>

              <button
                className="btn btn--ghost"
                disabled={isOutOfStock}
                onClick={() => handleAdd(true)}
              >
                Buy Now
              </button>

              <button
                type="button"
                className="btn btn--ghost"
                onClick={() =>
                  navigate('/contact', {
                    state: {
                      subject: 'Buy & Sell',
                      device: `${product.name}${selectedStorage ? ' ' + selectedStorage : ''}${selectedColor ? ' ' + selectedColor : ''}`,
                    },
                  })
                }
              >
                Ask about this phone
              </button>
            </div>

            {/* Expandable accordions */}
            <div className="pd-accordions">
              {accordions.map((acc) => {
                const isOpen = openAccordion === acc.key;
                return (
                  <div className={`pd-acc-item ${isOpen ? 'is-open' : ''}`} key={acc.key}>
                    <button
                      type="button"
                      className="pd-acc-trigger"
                      onClick={() => setOpenAccordion(isOpen ? '' : acc.key)}
                    >
                      <span>{acc.title}</span>
                      <span>{isOpen ? '−' : '+'}</span>
                    </button>
                    {isOpen && <div className="pd-acc-body">{acc.content}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
