import { useState, useRef, useEffect, useMemo } from "react";

export default function SearchableSelect({
  id,
  label,
  options,
  value,
  onChange,
  disabled,
  loading,
  displayKey = "label",
  valueKey = "value",
  placeholder = "— Select —",
  loadingText = "Loading...",
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const selectedOption = options.find((o) => String(o[valueKey]) === String(value));

  const filtered = useMemo(() => {
    if (!query) return options;
    const q = query.toLowerCase();
    return options.filter((o) => o[displayKey].toLowerCase().includes(q));
  }, [options, query, displayKey]);

  useEffect(() => {
    setHighlightIdx(-1);
  }, [filtered]);

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("touchstart", handleClick);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("touchstart", handleClick);
    };
  }, []);

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightIdx < 0 || !listRef.current) return;
    const el = listRef.current.children[highlightIdx];
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [highlightIdx]);

  // Reset query when value is cleared externally
  useEffect(() => {
    if (!value) setQuery("");
  }, [value]);

  function handleSelect(opt) {
    onChange(String(opt[valueKey]));
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  }

  function handleInputFocus() {
    if (!disabled && !loading) {
      setOpen(true);
      setQuery("");
    }
  }

  function handleKeyDown(e) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setOpen(true);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightIdx((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightIdx((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (highlightIdx >= 0 && filtered[highlightIdx]) {
          handleSelect(filtered[highlightIdx]);
        }
        break;
      case "Escape":
        setOpen(false);
        setQuery("");
        inputRef.current?.blur();
        break;
    }
  }

  function handleClear(e) {
    e.stopPropagation();
    onChange("");
    setQuery("");
    setOpen(false);
  }

  const showClear = value && !disabled && !loading;

  return (
    <div className="ss-group" ref={wrapperRef}>
      <label htmlFor={id}>{label}</label>
      <div className={`ss-input-wrap ${disabled ? "ss-disabled" : ""} ${open ? "ss-open" : ""}`}>
        <input
          ref={inputRef}
          id={id}
          type="text"
          className="ss-input"
          placeholder={loading ? loadingText : selectedOption ? selectedOption[displayKey] : placeholder}
          value={open ? query : selectedOption ? selectedOption[displayKey] : ""}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          disabled={disabled || loading}
          autoComplete="off"
          readOnly={!open}
        />
        {showClear && (
          <button className="ss-clear" onClick={handleClear} type="button" aria-label="Clear">
            ✕
          </button>
        )}
        <span className={`ss-arrow ${open ? "ss-arrow-up" : ""}`} />
      </div>
      {open && (
        <ul className="ss-list" ref={listRef} role="listbox">
          {filtered.length === 0 ? (
            <li className="ss-no-match">No matches found</li>
          ) : (
            filtered.map((opt, i) => (
              <li
                key={opt[valueKey]}
                role="option"
                aria-selected={String(opt[valueKey]) === String(value)}
                className={`ss-option ${i === highlightIdx ? "ss-highlighted" : ""} ${String(opt[valueKey]) === String(value) ? "ss-selected" : ""}`}
                onMouseDown={() => handleSelect(opt)}
                onMouseEnter={() => setHighlightIdx(i)}
              >
                {opt[displayKey]}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
