import { useEffect, useRef, useState } from 'react';
import './SearchableSelect.css';

export default function SearchableSelect({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filtered = options.filter((opt) =>
    String(opt).toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className={`sselect ${disabled ? 'is-disabled' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className="sselect__trigger"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setOpen((o) => !o);
            setQuery('');
          }
        }}
        aria-expanded={open}
      >
        <span className={value ? '' : 'sselect__placeholder'}>
          {value || placeholder}
        </span>
        <span className="sselect__arrow">▾</span>
      </button>

      {open && !disabled && (
        <div className="sselect__menu">
          <div className="sselect__search-wrap">
            <input
              type="text"
              className="sselect__search"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </div>
          <div className="sselect__list">
            {filtered.length === 0 ? (
              <div className="sselect__empty">No matching models found</div>
            ) : (
              filtered.map((opt) => (
                <button
                  type="button"
                  key={opt}
                  className={`sselect__option ${opt === value ? 'is-selected' : ''}`}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                    setQuery('');
                  }}
                >
                  {opt}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
