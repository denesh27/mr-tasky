const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const suggestCache = new Map();
const reverseCache = new Map();

const getCached = (cache, key) => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
};

const setCached = (cache, key, value) => {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
};

const uniqueParts = (parts) => {
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    const clean = typeof part === "string" ? part.trim() : "";
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
};

export const formatPhotonFeature = (feature) => {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;

  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const streetLine =
    props.housenumber && props.street
      ? `${props.housenumber} ${props.street}`
      : props.street || "";

  const primary =
    props.name ||
    streetLine ||
    props.locality ||
    props.district ||
    props.city ||
    "";
  if (!primary) return null;

  const secondaryParts = uniqueParts([
    streetLine !== primary ? streetLine : "",
    props.district,
    props.locality,
    props.city || props.county,
    props.state,
    props.postcode,
  ]).filter((p) => p.toLowerCase() !== primary.toLowerCase());

  const secondary = secondaryParts.join(", ");
  const label = secondary ? `${primary}, ${secondary}` : primary;

  return { primary, secondary, label, lat, lng };
};

export const formatNominatimResult = (item) => {
  const lat = Number.parseFloat(item?.lat);
  const lng = Number.parseFloat(item?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const addr = item?.address || {};
  const roadLine =
    addr.house_number && addr.road
      ? `${addr.house_number} ${addr.road}`
      : addr.road || "";

  const primary =
    item?.name ||
    roadLine ||
    addr.neighbourhood ||
    addr.suburb ||
    addr.town ||
    addr.city ||
    (item?.display_name || "").split(",")[0]?.trim() ||
    "";
  if (!primary) return null;

  const locality = addr.city || addr.town || addr.village || addr.municipality || "";
  const secondaryParts = uniqueParts([
    roadLine !== primary ? roadLine : "",
    addr.neighbourhood,
    addr.suburb,
    locality,
    addr.state,
    addr.postcode,
  ]).filter((p) => p.toLowerCase() !== primary.toLowerCase());

  const secondary = secondaryParts.join(", ");
  const label = secondary ? `${primary}, ${secondary}` : primary;

  return { primary, secondary, label, lat, lng };
};

const fetchWithTimeout = async (url, timeoutMs = 4000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "MR-TASKY-Marketplace/2.0" },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export const suggestAddresses = async (rawQuery) => {
  const q = typeof rawQuery === "string" ? rawQuery.trim() : "";
  if (q.length < 3) return [];

  const cacheKey = q.toLowerCase();
  const cached = getCached(suggestCache, cacheKey);
  if (cached) return cached;

  const suggestions = [];
  const seenLabels = new Set();

  const pushUnique = (item) => {
    if (!item || !item.label) return;
    const key = item.label.toLowerCase();
    if (seenLabels.has(key)) return;
    seenLabels.add(key);
    suggestions.push(item);
  };

  // 1. Primary: Photon autocomplete biased to Klang Valley & Malaysia
  const photonQuery = q.toLowerCase().includes("malaysia")
    ? q
    : `${q} Malaysia`;
  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(photonQuery)}&limit=8&lat=3.139&lon=101.6869&lang=en`;
  const photonData = await fetchWithTimeout(photonUrl, 4000);

  if (Array.isArray(photonData?.features)) {
    for (const feature of photonData.features) {
      const code = feature?.properties?.countrycode;
      if (code && String(code).toUpperCase() !== "MY") continue;
      pushUnique(formatPhotonFeature(feature));
      if (suggestions.length >= 5) break;
    }
  }

  // 2. Fallback: Nominatim Malaysia search if Photon returned few/no hits
  if (suggestions.length < 2) {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=my&limit=5&q=${encodeURIComponent(q)}`;
    const nomData = await fetchWithTimeout(nomUrl, 4000);
    if (Array.isArray(nomData)) {
      for (const item of nomData) {
        pushUnique(formatNominatimResult(item));
        if (suggestions.length >= 5) break;
      }
    }
  }

  setCached(suggestCache, cacheKey, suggestions);
  return suggestions;
};

export const reverseGeocode = async (lat, lng) => {
  const roundedKey = `${Number(lat).toFixed(4)},${Number(lng).toFixed(4)}`;
  const cached = getCached(reverseCache, roundedKey);
  if (cached) return cached;

  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const data = await fetchWithTimeout(url, 4000);
  if (!data || data.error) return null;

  const formatted = formatNominatimResult(data);
  if (formatted) setCached(reverseCache, roundedKey, formatted);
  return formatted;
};

export const geocodeAddress = async (address) => {
  if (!address || !address.trim()) return null;
  const results = await suggestAddresses(address);
  if (results.length > 0) {
    return { lat: results[0].lat, lng: results[0].lng };
  }
  return null;
};
