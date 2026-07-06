import { useState, useEffect, useCallback } from "react";
import { fetchDistricts, fetchTaluks, fetchShops, fetchShopStatus } from "./api";
import "./App.css";

const STORAGE_KEY = "tnpds_favorite";

function saveFavorite(fav) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fav));
}

function loadFavorite() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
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

function ShopCard({ status }) {
  if (!status) return null;
  const shop = status.fpsStoreDto;
  const hours = status.posOperatingHoursDto;
  const isOnline = status.onlineStatus === "Yes";

  return (
    <div className={`shop-card ${isOnline ? "card-online" : "card-offline"}`}>
      <div className="shop-header">
        <div>
          <h2 className="shop-name">{shop.name}</h2>
          <p className="shop-code">{shop.code}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="shop-details">
        <div className="detail-group">
          <h3>Location</h3>
          <p>{shop.addressLine1}</p>
          <p>{shop.addressLine3}, {shop.ltaluk}</p>
          <p>{shop.ldistrict} — {shop.addressLine2}</p>
          {shop.latitude && shop.longitude && (
            <p>
              <a
                href={`https://www.google.com/maps?q=${shop.latitude},${shop.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Maps ↗
              </a>
            </p>
          )}
        </div>

        <div className="detail-group">
          <h3>Contact</h3>
          <p>{shop.contactPerson}</p>
          {shop.phoneNumber && (
            <p><a href={`tel:${shop.phoneNumber}`}>{shop.phoneNumber}</a></p>
          )}
        </div>

        {hours && (
          <div className="detail-group">
            <h3>Operating Hours</h3>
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

        <div className="detail-group">
          <h3>Stats</h3>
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
  const [hasFavorite, setHasFavorite] = useState(false);

  useEffect(() => {
    fetchDistricts()
      .then(setDistricts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading((l) => ({ ...l, districts: false })));
  }, []);

  // Auto-load favorite after districts are loaded
  useEffect(() => {
    if (districts.length === 0) return;
    const fav = loadFavorite();
    if (fav) {
      setHasFavorite(true);
      setSelectedDistrict(fav.districtId);
    }
  }, [districts]);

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

        const fav = loadFavorite();
        if (fav && fav.districtId === Number(districtId) && fav.talukId) {
          setSelectedTaluk(fav.talukId);
        }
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

        const fav = loadFavorite();
        if (fav && fav.talukId === Number(talukId) && fav.shopCode) {
          setSelectedShop(fav.shopCode);
        }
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

  // Cascade favorite auto-selection
  useEffect(() => {
    if (selectedDistrict && districts.length && taluks.length === 0 && !loading.taluks) {
      handleDistrictChange(selectedDistrict);
    }
  }, [selectedDistrict, districts, taluks.length, loading.taluks, handleDistrictChange]);

  useEffect(() => {
    if (selectedTaluk && taluks.length && shops.length === 0 && !loading.shops) {
      handleTalukChange(selectedTaluk);
    }
  }, [selectedTaluk, taluks.length, shops.length, loading.shops, handleTalukChange]);

  useEffect(() => {
    if (selectedShop && shops.length && !shopStatus && !loading.status) {
      handleShopChange(selectedShop);
    }
  }, [selectedShop, shops.length, shopStatus, loading.status, handleShopChange]);

  function handleSaveFavorite() {
    const shop = shops.find((s) => s.code === selectedShop);
    if (!shop) return;
    saveFavorite({
      districtId: Number(selectedDistrict),
      talukId: Number(selectedTaluk),
      shopCode: selectedShop,
    });
    setHasFavorite(true);
  }

  function handleClearFavorite() {
    localStorage.removeItem(STORAGE_KEY);
    setHasFavorite(false);
  }

  function handleRefresh() {
    if (selectedShop) handleShopChange(selectedShop);
  }

  const isAnyLoading = Object.values(loading).some(Boolean);

  return (
    <div className="app">
      <header className="header">
        <h1>
          <span className="header-icon">🍚</span>
          TN PDS Status
        </h1>
        <p className="subtitle">Quick ration shop status checker for Tamil Nadu</p>
      </header>

      {error && (
        <div className="error-bar">
          <span>⚠ {error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <div className="controls">
        <div className="select-group">
          <label htmlFor="district">District / மாவட்டம்</label>
          <select
            id="district"
            value={selectedDistrict}
            onChange={(e) => handleDistrictChange(e.target.value)}
            disabled={loading.districts}
          >
            <option value="">
              {loading.districts ? "Loading..." : "— Select District —"}
            </option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.tname}
              </option>
            ))}
          </select>
        </div>

        <div className="select-group">
          <label htmlFor="taluk">Taluk / தாலுகா</label>
          <select
            id="taluk"
            value={selectedTaluk}
            onChange={(e) => handleTalukChange(e.target.value)}
            disabled={!selectedDistrict || loading.taluks}
          >
            <option value="">
              {loading.taluks ? "Loading..." : "— Select Taluk —"}
            </option>
            {taluks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} — {t.tname}
              </option>
            ))}
          </select>
        </div>

        <div className="select-group">
          <label htmlFor="shop">Shop / கடை</label>
          <select
            id="shop"
            value={selectedShop}
            onChange={(e) => handleShopChange(e.target.value)}
            disabled={!selectedTaluk || loading.shops}
          >
            <option value="">
              {loading.shops ? "Loading..." : "— Select Shop —"}
            </option>
            {shops.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="actions">
          {selectedShop && shopStatus && (
            <>
              <button className="btn btn-refresh" onClick={handleRefresh} disabled={loading.status}>
                {loading.status ? "Checking..." : "↻ Refresh"}
              </button>
              <button className="btn btn-fav" onClick={handleSaveFavorite}>
                ★ Save as Favorite
              </button>
            </>
          )}
          {hasFavorite && (
            <button className="btn btn-clear" onClick={handleClearFavorite}>
              Clear Favorite
            </button>
          )}
        </div>
      </div>

      {isAnyLoading && !shopStatus && (
        <div className="loader">
          <div className="spinner" />
        </div>
      )}

      <ShopCard status={shopStatus} />

      <footer className="footer">
        <p>
          Data from{" "}
          <a href="https://www.tnpds.gov.in" target="_blank" rel="noopener noreferrer">
            tnpds.gov.in
          </a>
          {" "}· Not affiliated with the Government of Tamil Nadu
        </p>
      </footer>
    </div>
  );
}
