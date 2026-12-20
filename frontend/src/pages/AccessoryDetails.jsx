import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAccessories, getImageUrl } from '../utils/api.js';
import { accessories as fallback } from '../data/fallback.js';
import { useCart } from '../components/CartContext';
import useDocumentMeta from '../utils/useDocumentMeta.js';
import './AccessoryDetails.css';

export default function AccessoryDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [accessory, setAccessory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [openAccordion, setOpenAccordion] = useState('specifications');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useDocumentMeta(
    accessory ? `${accessory.name} | Mtech n repairs` : 'Accessory Details | Mtech n repairs',
    accessory?.description || 'Accessory details from Mtech n repairs.'
  );

  useEffect(() => {
    let active = true;

    getAccessories()
      .then((res) => {
        if (!active) return;
        const items = res.data?.data || [];
        const found = items.find((item) => String(item.id) === String(id));
        setAccessory(found || null);
      })
      .catch(() => {
        const found = fallback.find((item) => String(item.id) === String(id));
        if (active) setAccessory(found || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const variants = useMemo(() => {
    if (!accessory || !Array.isArray(accessory.variants)) return [];
    return accessory.variants;
  }, [accessory]);

  const isFitItem =
    accessory?.category === 'Cases' ||
    accessory?.category === 'Screen Protectors';

  const modelOptions = useMemo(() => {
    const set = new Set();
    variants.forEach((v) => v.model && set.add(v.model));
    if (set.size === 0 && accessory?.compatibleModels) {
      accessory.compatibleModels
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((m) => set.add(m));
    }
    if (set.size === 0 && isFitItem) {
      ['iPhone 15', 'iPhone 14', 'iPhone 13', 'Galaxy S24', 'Universal'].forEach((m) =>
        set.add(m)
      );
    }
    return Array.from(set);
  }, [accessory, variants, isFitItem]);

  // Only offer colours matching the selected model when variants specify models
  const colorOptions = useMemo(() => {
    const set = new Set();
    variants
      .filter((v) => !selectedModel || !v.model || v.model === selectedModel)
      .forEach((v) => v.color && set.add(v.color));
    if (set.size === 0 && isFitItem) {
      ['Black', 'Clear', 'Blue'].forEach((c) => set.add(c));
    }
    return Array.from(set);
  }, [variants, selectedModel, isFitItem]);

  const styleOptions = useMemo(() => {
    const set = new Set();
    variants
      .filter(
        (v) =>
          (!selectedModel || !v.model || v.model === selectedModel) &&
          (!selectedColor || !v.color || v.color === selectedColor)
      )
      .forEach((v) => v.style && set.add(v.style));
    if (set.size === 0 && accessory?.caseStyles) {
      accessory.caseStyles
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => set.add(s));
    }
    return Array.from(set);
  }, [accessory, variants, selectedModel, selectedColor]);

  useEffect(() => {
    if (!accessory) return;
    setSelectedModel(modelOptions[0] || '');
  }, [accessory, modelOptions]);

  useEffect(() => {
    setSelectedColor(colorOptions[0] || '');
  }, [colorOptions]);

  useEffect(() => {
    setSelectedStyle(styleOptions[0] || '');
  }, [styleOptions]);

  const activeVariant = useMemo(() => {
    if (!variants.length) return null;
    return (
      variants.find(
        (v) =>
          (!selectedModel || !v.model || v.model === selectedModel) &&
          (!selectedColor || !v.color || v.color === selectedColor) &&
          (!selectedStyle || !v.style || v.style === selectedStyle)
      ) ||
      variants.find((v) => !selectedModel || v.model === selectedModel) ||
      variants[0]
    );
  }, [variants, selectedModel, selectedColor, selectedStyle]);

  const currentPrice = activeVariant?.price ?? accessory?.price ?? 0;
  const currentStock =
    activeVariant?.stock !== undefined
      ? Number(activeVariant.stock)
      : accessory?.inStock !== undefined
        ? Number(accessory.inStock)
        : 1;
  const isOutOfStock = currentStock <= 0;

  const photos = useMemo(() => {
    const list = [];
    if (activeVariant?.image) list.push(activeVariant.image);
    if (accessory?.image && !list.includes(accessory.image)) list.push(accessory.image);
    if (Array.isArray(accessory?.galleryImages)) {
      accessory.galleryImages.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list;
  }, [accessory, activeVariant]);

  useEffect(() => {
    setActivePhotoIndex(0);
  }, [activeVariant]);

  if (loading) {
    return (
      <section className="section accessory-details">
        <div className="container">
          <p>Loading accessory...</p>
        </div>
      </section>
    );
  }

  if (!accessory) {
    return (
      <section className="section accessory-details">
        <div className="container accessory-not-found">
          <h1>Accessory Not Found</h1>
          <p>Sorry, this accessory is no longer available.</p>
          <Link to="/accessories" className="btn">
            Back to Accessories
          </Link>
        </div>
      </section>
    );
  }

  const activeImage = photos[activePhotoIndex] || '';

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const optionSummary = [selectedModel, selectedColor, selectedStyle]
      .filter(Boolean)
      .join(' · ');
    addToCart({
      id: accessory.id,
      itemType: 'accessory',
      name: optionSummary ? `${accessory.name} (${optionSummary})` : accessory.name,
      price: Number(currentPrice),
      image: activeImage || accessory.image,
      category: accessory.category,
      selectedModel,
      selectedColor,
      selectedStyle,
      variantKey: `${selectedModel}::${selectedColor}::${selectedStyle}`,
      quantity,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2500);
  };

  return (
    <section className="section accessory-details">
      <div className="container">
        <Link to="/accessories" className="accessory-details__back">
          ← Back to Accessories
        </Link>

        <div className="accessory-details__grid">
          <div className="acc-gallery">
            <div className="accessory-details__image">
              {activeImage ? (
                <img src={getImageUrl(activeImage)} alt={accessory.name} />
              ) : (
                <div className="accessory-details__no-image">No Image</div>
              )}
            </div>

            {photos.length > 1 && (
              <div className="acc-thumbs">
                {photos.map((src, idx) => (
                  <button
                    type="button"
                    key={`${src}-${idx}`}
                    className={`acc-thumb ${idx === activePhotoIndex ? 'is-active' : ''}`}
                    onClick={() => setActivePhotoIndex(idx)}
                  >
                    <img src={getImageUrl(src)} alt={`${accessory.name} ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="accessory-details__content">
            <span className="accessory-details__category">{accessory.category}</span>

            <h1>{accessory.name}</h1>

            <div className="accessory-details__price">
              £{Number(currentPrice || 0).toFixed(2)}
            </div>

            {accessory.description && (
              <p className="accessory-details__description">{accessory.description}</p>
            )}

            {/* Compatibility & What's Included */}
            <div className="acc-meta-box">
              {accessory.compatibleModels && (
                <div>
                  <span>Exact compatibility:</span>{' '}
                  <strong>{accessory.compatibleModels}</strong>
                </div>
              )}
              {accessory.whatsIncluded && (
                <div>
                  <span>What&apos;s included:</span>{' '}
                  <strong>{accessory.whatsIncluded}</strong>
                </div>
              )}
              <div>
                <span>Stock:</span>{' '}
                <strong className={isOutOfStock ? 'acc-out-of-stock' : ''}>
                  {isOutOfStock ? 'Out of stock' : 'In stock'}
                </strong>
              </div>
            </div>

            {/* Option selectors: Phone model, Colour, Case style, Quantity */}
            <div className="acc-selectors-grid">
              {modelOptions.length > 0 && (
                <label className="acc-selector">
                  <span>Phone model</span>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                  >
                    {modelOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {colorOptions.length > 0 && (
                <label className="acc-selector">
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

              {styleOptions.length > 0 && (
                <label className="acc-selector">
                  <span>Case style</span>
                  <select
                    value={selectedStyle}
                    onChange={(e) => setSelectedStyle(e.target.value)}
                  >
                    {styleOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="acc-selector">
                <span>Quantity</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, currentStock)}
                  value={quantity}
                  disabled={isOutOfStock}
                  onChange={(e) =>
                    setQuantity(Math.max(1, Math.min(Number(e.target.value) || 1, Math.max(1, currentStock))))
                  }
                />
              </label>
            </div>

            <div className="accessory-details__actions">
              <button
                type="button"
                className="btn btn--gold accessory-details__cart"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
              >
                {isOutOfStock ? 'Out of Stock' : addedFeedback ? 'Added to Cart ✓' : 'Add to Cart'}
              </button>

              <Link to="/cart" className="btn btn--ghost accessory-details__view-cart">
                View Cart
              </Link>
            </div>

            {/* Expandable sections: Specifications & Delivery/Returns */}
            <div className="acc-accordions">
              <div className="acc-acc-item">
                <button
                  type="button"
                  className="acc-acc-trigger"
                  onClick={() =>
                    setOpenAccordion(openAccordion === 'specifications' ? '' : 'specifications')
                  }
                >
                  <span>Specifications</span>
                  <span>{openAccordion === 'specifications' ? '−' : '+'}</span>
                </button>
                {openAccordion === 'specifications' && (
                  <div className="acc-acc-body">
                    {accessory.specifications ||
                      `Category: ${accessory.category}${
                        accessory.compatibleModels ? ` · Compatible with: ${accessory.compatibleModels}` : ''
                      }.`}
                  </div>
                )}
              </div>

              <div className="acc-acc-item">
                <button
                  type="button"
                  className="acc-acc-trigger"
                  onClick={() =>
                    setOpenAccordion(openAccordion === 'delivery' ? '' : 'delivery')
                  }
                >
                  <span>Delivery &amp; Returns</span>
                  <span>{openAccordion === 'delivery' ? '−' : '+'}</span>
                </button>
                {openAccordion === 'delivery' && (
                  <div className="acc-acc-body">
                    Same-day shop collection available, or tracked UK delivery. 14-day returns in original unused packaging.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
