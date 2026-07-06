import { useState, useEffect, useCallback } from "react";
import { fetchDistricts, fetchTaluks, fetchShops, fetchShopStatus } from "./api";
import SearchableSelect from "./SearchableSelect";
import "./App.css";

const FAVS_KEY = "tnpds_favorites";

function loadFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAVS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveFavorites(favs) {
  localStorage.setItem(FAVS_KEY, JSON.stringify(favs));
}

function StatusBadge({ status }) {
  if (!status) return null;
  const isOnline = status.onlineStatus === "Yes";
  return (
    <div className={`status-badge ${isOnline ? "online" : "offline"}`}>
      <span className="status-dot" />
      <span className="status-text">{isOnline ? "Online" : "Offline"}</span>
    </div>
  );
}

function StepIndicator({ step }) {
  const steps = ["District", "Taluk", "Shop"];
  return (
    <div className="steps">
      {steps.map((label, i) => (
        <div key={label} className={`step ${i < step ? "step-done" : ""} ${i === step ? "step-active" : ""}`}>
          <div className="step-circle">{i < step ? "✓" : i + 1}</div>
          <span className="step-label">{label}</span>
          {i < 2 && <div className={`step-line ${i < step ? "step-line-done" : ""}`} />}
        </div>
      ))}
    </div>
  );
}

function ShopCard({ status, isFavorited, onAddFavorite, onRefresh, refreshing }) {
  if (!status) return null;
  const shop = status.fpsStoreDto;
  const hours = status.posOperatingHoursDto;
  const isOnline = status.onlineStatus === "Yes";

  return (
    <div className={`shop-card ${isOnline ? "card-online" : "card-offline"}`}>
      <div className="shop-header">
        <StatusBadge status={status} />
        <div className="shop-header-actions">
          <button className="icon-btn" onClick={onRefresh} disabled={refreshing} title="Refresh">
            <span className={refreshing ? "icon-spin" : ""}>↻</span>
          </button>
          {!isFavorited && (
            <button className="icon-btn icon-btn-fav" onClick={onAddFavorite} title="Add to Favorites">☆</button>
          )}
          {isFavorited && (
            <span className="icon-btn icon-btn-faved" title="Favorited">★</span>
          )}
        </div>
      </div>

      <h2 className="shop-name">{shop.name}</h2>
      <p className="shop-code">{shop.code}</p>

      <div className="shop-divider" />

      <div className="shop-details">
        <div className="detail-row">
          <span className="detail-icon">📍</span>
          <div>
            <p>{shop.addressLine1}</p>
            <p>{shop.addressLine3}, {shop.ltaluk}</p>
            <p className="detail-sub">{shop.ldistrict} — {shop.addressLine2}</p>
            {shop.latitude && shop.longitude && (
              <a
                className="detail-link"
                href={`https://www.google.com/maps?q=${shop.latitude},${shop.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Maps ↗
              </a>
            )}
          </div>
        </div>

        <div className="detail-row">
          <span className="detail-icon">👤</span>
          <div>
            <p>{shop.contactPerson}</p>
            {shop.phoneNumber && (
              <a className="detail-link" href={`tel:${shop.phoneNumber}`}>{shop.phoneNumber}</a>
            )}
          </div>
        </div>

        {hours && (
          <div className="detail-row">
            <span className="detail-icon">🕐</span>
            <div className="hours-grid">
              <div className="hour-block">
                <span className="hour-block-label">Session 1</span>
                <span className="hour-block-time">
                  {hours.firstSessionOpeningTime?.slice(0, 5)} – {hours.firstSessionClosingTime?.slice(0, 5)}
                </span>
              </div>
              <div className="hour-block">
                <span className="hour-block-label">Session 2</span>
                <span className="hour-block-time">
                  {hours.secondSessionOpeningTime?.slice(0, 5)} – {hours.secondSessionClosingTime?.slice(0, 5)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat">
          <span className="stat-value">{status.numberOfCards?.toLocaleString()}</span>
          <span className="stat-label">Cards</span>
        </div>
        <div className="stat">
          <span className="stat-value">{status.numberOfBeneficiaries?.toLocaleString()}</span>
          <span className="stat-label">Beneficiaries</span>
        </div>
        <div className="stat">
          <span className="stat-value">{status.noOfAadhaarNoRegistered?.toLocaleString()}</span>
          <span className="stat-label">Aadhaar</span>
        </div>
      </div>
    </div>
  );
}

function FavoritesList({ favorites, onSelect, onRemove, activeShopCode }) {
  if (favorites.length === 0) return null;

  return (
    <div className="favorites-panel">
      <div className="favorites-header">
        <span className="favorites-title">★ Favorites</span>
        {favorites.length > 2 && (
          <span className="favorites-scroll-hint">Swipe →</span>
        )}
      </div>
      <div className="favorites-list">
        {favorites.map((fav) => (
          <div
            key={fav.shopCode}
            className={`fav-chip ${fav.shopCode === activeShopCode ? "fav-chip-active" : ""}`}
          >
            <button className="fav-chip-btn" onClick={() => onSelect(fav)}>
              <span className="fav-chip-name">{fav.shopName}</span>
              <span className="fav-chip-meta">{fav.shopCode} · {fav.talukName}</span>
            </button>
            <button
              className="fav-chip-remove"
              onClick={(e) => { e.stopPropagation(); onRemove(fav.shopCode); }}
              aria-label="Remove favorite"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [districts, setDistricts] = useState([]);
  const [taluks, setTaluks] = useState([]);
  const [shops, setShops] = useState([]);
  const [shopStatus, setShopStatus] = useState(null);

  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedTaluk, setSelectedTaluk] = useState("");
  const [selectedShop, setSelectedShop] = useState("");

  const [loading, setLoading] = useState({ districts: true, taluks: false, shops: false, status: false });
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState(loadFavorites);

  const districtOptions = districts.map((d) => ({
    value: d.id,
    label: `${d.name} — ${d.tname}`,
  }));

  const talukOptions = taluks.map((t) => ({
    value: t.id,
    label: `${t.name} — ${t.tname}`,
  }));

  const shopOptions = shops.map((s) => ({
    value: s.code,
    label: `${s.code} — ${s.name}`,
  }));

  const currentStep = selectedShop ? 3 : selectedTaluk ? 2 : selectedDistrict ? 1 : 0;

  useEffect(() => {
    fetchDistricts()
      .then(setDistricts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, districts: false })));
  }, []);

  const handleDistrictChange = useCallback(
    async (districtId) => {
      setSelectedDistrict(districtId);
      setSelectedTaluk("");
      setSelectedShop("");
      setTaluks([]);
      setShops([]);
      setShopStatus(null);

      if (!districtId) return;

      const dist = districts.find((d) => d.id === Number(districtId));
      if (!dist) return;

      setLoading((l) => ({ ...l, taluks: true }));
      setError(null);
      try {
        const data = await fetchTaluks(dist.id, dist.name);
        setTaluks(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading((l) => ({ ...l, taluks: false }));
      }
    },
    [districts]
  );

  const handleTalukChange = useCallback(
    async (talukId) => {
      setSelectedTaluk(talukId);
      setSelectedShop("");
      setShops([]);
      setShopStatus(null);

      if (!talukId) return;

      setLoading((l) => ({ ...l, shops: true }));
      setError(null);
      try {
        const data = await fetchShops(Number(talukId));
        setShops(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading((l) => ({ ...l, shops: false }));
      }
    },
    []
  );

  const handleShopChange = useCallback(
    async (shopCode) => {
      setSelectedShop(shopCode);
      setShopStatus(null);

      if (!shopCode) return;

      const shop = shops.find((s) => s.code === shopCode);
      if (!shop) return;

      setLoading((l) => ({ ...l, status: true }));
      setError(null);
      try {
        const data = await fetchShopStatus(shop.code, shop.id);
        setShopStatus(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading((l) => ({ ...l, status: false }));
      }
    },
    [shops]
  );

  const loadShopDirect = useCallback(
    async (fav) => {
      setSelectedDistrict("");
      setSelectedTaluk("");
      setSelectedShop(fav.shopCode);
      setTaluks([]);
      setShops([]);
      setShopStatus(null);

      setLoading((l) => ({ ...l, status: true }));
      setError(null);
      try {
        const data = await fetchShopStatus(fav.shopCode, fav.shopId);
        setShopStatus(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading((l) => ({ ...l, status: false }));
      }
    },
    []
  );

  function handleAddFavorite() {
    const shop = shops.find((s) => s.code === selectedShop);
    if (!shop) return;

    const already = favorites.some((f) => f.shopCode === shop.code);
    if (already) return;

    const dist = districts.find((d) => d.id === Number(selectedDistrict));
    const taluk = taluks.find((t) => t.id === Number(selectedTaluk));

    const newFav = {
      shopCode: shop.code,
      shopId: shop.id,
      shopName: shop.name,
      districtId: Number(selectedDistrict),
      districtName: dist?.name || "",
      talukId: Number(selectedTaluk),
      talukName: taluk?.name || "",
    };

    const updated = [...favorites, newFav];
    setFavorites(updated);
    saveFavorites(updated);
  }

  function handleRemoveFavorite(shopCode) {
    const updated = favorites.filter((f) => f.shopCode !== shopCode);
    setFavorites(updated);
    saveFavorites(updated);
  }

  const isCurrentShopFavorited = favorites.some((f) => f.shopCode === selectedShop);

  function handleRefresh() {
    if (selectedShop && shops.length) {
      handleShopChange(selectedShop);
    } else if (selectedShop && shopStatus) {
      const shop = shopStatus.fpsStoreDto;
      if (shop) {
        setShopStatus(null);
        setLoading((l) => ({ ...l, status: true }));
        fetchShopStatus(shop.code, shop.id)
          .then(setShopStatus)
          .catch((e) => setError(e.message))
          .finally(() => setLoading((l) => ({ ...l, status: false })));
      }
    }
  }

  const isAnyLoading = Object.values(loading).some(Boolean);

  return (
    <div className="app">
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">
            <span className="logo-tn">TN</span>
          </div>
          <div>
            <h1>TNPDS Status</h1>
            <p className="subtitle">Ration shop status checker</p>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-bar">
          <span>⚠ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <FavoritesList
        favorites={favorites}
        onSelect={loadShopDirect}
        onRemove={handleRemoveFavorite}
        activeShopCode={selectedShop}
      />

      <div className="controls">
        <StepIndicator step={currentStep} />

        <div className="controls-fields">
          <SearchableSelect
            id="district"
            label="District / மாவட்டம்"
            options={districtOptions}
            value={selectedDistrict}
            onChange={handleDistrictChange}
            disabled={loading.districts}
            loading={loading.districts}
            placeholder="Search district..."
            loadingText="Loading..."
          />

          <SearchableSelect
            id="taluk"
            label="Taluk / தாலுகா"
            options={talukOptions}
            value={selectedTaluk}
            onChange={handleTalukChange}
            disabled={!selectedDistrict || loading.taluks}
            loading={loading.taluks}
            placeholder="Search taluk..."
            loadingText="Loading..."
          />

          <SearchableSelect
            id="shop"
            label="Shop / கடை"
            options={shopOptions}
            value={selectedShop}
            onChange={handleShopChange}
            disabled={!selectedTaluk || loading.shops}
            loading={loading.shops}
            placeholder="Search shop..."
            loadingText="Loading..."
          />
        </div>
      </div>

      {isAnyLoading && !shopStatus && (
        <div className="loader">
          <div className="spinner" />
        </div>
      )}

      <ShopCard
        status={shopStatus}
        isFavorited={isCurrentShopFavorited}
        onAddFavorite={handleAddFavorite}
        onRefresh={handleRefresh}
        refreshing={loading.status}
      />

      <footer className="footer">
        <a href="https://tn-ration-status.vercel.app/" rel="noopener noreferrer">
          tn-ration-status.vercel.app
        </a>
        <span className="footer-sep">·</span>
        Data from{" "}
        <a href="https://www.tnpds.gov.in" target="_blank" rel="noopener noreferrer">
          tnpds.gov.in
        </a>
      </footer>
    </div>
  );
}
