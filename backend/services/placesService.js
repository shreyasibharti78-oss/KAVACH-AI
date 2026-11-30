/**
 * Nearby Police Station Finder Service.
 * Uses Google Maps Places API when GOOGLE_MAPS_API_KEY is configured,
 * or falls back to authorized OpenStreetMap Overpass + Nominatim APIs.
 * Never invents station names, addresses, or phone numbers.
 */

export const isGooglePlacesConfigured = () => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  return Boolean(key && key !== 'your_google_maps_api_key_here');
};

const haversineKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
};

export const geocodeManualLocation = async (query) => {
  if (!query || !query.trim()) throw new Error('Location search query is required.');

  if (isGooglePlacesConfigured()) {
    const key = process.env.GOOGLE_MAPS_API_KEY;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      query.trim()
    )}&key=${key}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.results?.length) {
      const loc = data.results[0].geometry.location;
      return {
        latitude: loc.lat,
        longitude: loc.lng,
        displayName: data.results[0].formatted_address,
        provider: 'google-geocode',
      };
    }
  }

  const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
    query.trim()
  )}`;
  const res = await fetch(osmUrl, {
    headers: { 'User-Agent': 'KAVACH-Personal-Safety-App/1.0' },
  });
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`Could not resolve location "${query}". Try a city, district, or landmark name.`);
  }

  return {
    latitude: Number(data[0].lat),
    longitude: Number(data[0].lon),
    displayName: data[0].display_name,
    provider: 'openstreetmap-nominatim',
  };
};

const fetchFromGooglePlaces = async (lat, lng, radiusMeters) => {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  const searchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&type=police&key=${key}`;
  const res = await fetch(searchUrl);
  const data = await res.json();

  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(data.error_message || `Google Places returned ${data.status}`);
  }

  const results = (data.results || []).slice(0, 15);
  const stations = await Promise.all(
    results.map(async (place) => {
      let phone = '';
      let formattedAddress = place.vicinity || '';
      try {
        const detailUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=formatted_phone_number,formatted_address&key=${key}`;
        const dRes = await fetch(detailUrl);
        const dJson = await dRes.json();
        phone = dJson.result?.formatted_phone_number || '';
        formattedAddress = dJson.result?.formatted_address || formattedAddress;
      } catch {
        // Leave phone blank if details fail
      }

      const pLat = place.geometry?.location?.lat;
      const pLng = place.geometry?.location?.lng;
      return {
        placeId: place.place_id,
        name: place.name,
        address: formattedAddress || 'Address not listed in source dataset',
        phone,
        latitude: pLat,
        longitude: pLng,
        distanceKm: haversineKm(lat, lng, pLat, pLng),
        mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}`,
        source: 'Google Maps Places API',
      };
    })
  );

  return stations.sort((a, b) => a.distanceKm - b.distanceKm);
};

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const fetchFromNominatimPolice = async (lat, lng, radiusMeters) => {
  const delta = Math.max(0.02, radiusMeters / 111000);
  const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&extratags=1&limit=15&q=police&bounded=1&viewbox=${viewbox}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'KAVACH-Personal-Safety-App/1.0' },
  });
  if (!res.ok) throw new Error(`Nominatim HTTP ${res.status}`);
  const data = await res.json();
  return (data || [])
    .map((item) => {
      const pLat = Number(item.lat);
      const pLng = Number(item.lon);
      if (Number.isNaN(pLat) || Number.isNaN(pLng)) return null;
      const tags = item.extratags || {};
      return {
        placeId: `nom-${item.place_id}`,
        name: item.name || item.display_name?.split(',')[0] || 'Police Station',
        address: item.display_name || 'Address not listed in OpenStreetMap',
        phone: tags.phone || tags['contact:phone'] || '',
        latitude: pLat,
        longitude: pLng,
        distanceKm: haversineKm(lat, lng, pLat, pLng),
        mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}`,
        source: 'OpenStreetMap Nominatim',
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm);
};

const fetchFromOverpassOSM = async (lat, lng, radiusMeters) => {
  const overpassQuery = `[out:json][timeout:10];
(
  node["amenity"="police"](around:${radiusMeters},${lat},${lng});
  way["amenity"="police"](around:${radiusMeters},${lat},${lng});
);
out center 25;`;

  let data = null;

  try {
    data = await Promise.any(
      OVERPASS_MIRRORS.map(async (endpoint) => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5500);
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            signal: controller.signal,
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'User-Agent': 'KAVACH-Personal-Safety-App/1.0',
            },
            body: `data=${encodeURIComponent(overpassQuery)}`,
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return await res.json();
        } finally {
          clearTimeout(timeout);
        }
      })
    );
  } catch {
    // All Overpass mirrors failed or timed out -> fast fallback to Nominatim bounded search
    return fetchFromNominatimPolice(lat, lng, radiusMeters).catch(() => []);
  }

  const elements = data.elements || [];

  const stations = elements
    .map((el) => {
      const pLat = el.lat ?? el.center?.lat;
      const pLng = el.lon ?? el.center?.lon;
      if (typeof pLat !== 'number' || typeof pLng !== 'number') return null;

      const tags = el.tags || {};
      const addressParts = [
        tags['addr:housenumber'],
        tags['addr:street'],
        tags['addr:suburb'] || tags['addr:neighbourhood'],
        tags['addr:city'] || tags['addr:town'] || tags['addr:district'],
        tags['addr:state'],
        tags['addr:postcode'],
      ].filter(Boolean);

      return {
        placeId: `osm-${el.type}-${el.id}`,
        name: tags.name || tags['name:en'] || 'Police Station (Unnamed in OSM)',
        address:
          tags['addr:full'] ||
          (addressParts.length ? addressParts.join(', ') : 'Address not listed in OpenStreetMap'),
        phone: tags.phone || tags['contact:phone'] || tags['emergency:phone'] || '',
        latitude: pLat,
        longitude: pLng,
        distanceKm: haversineKm(lat, lng, pLat, pLng),
        mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${pLat},${pLng}`,
        source: 'OpenStreetMap Overpass API',
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return stations;
};

export const findNearbyPoliceStations = async ({ latitude, longitude, radiusKm = 5 }) => {
  const radiusMeters = Math.min(25000, Math.max(500, Math.round(radiusKm * 1000)));

  if (isGooglePlacesConfigured()) {
    try {
      const stations = await fetchFromGooglePlaces(latitude, longitude, radiusMeters);
      return { stations, provider: 'Google Maps Places API' };
    } catch (err) {
      console.warn('[Places] Google fallback to Overpass:', err.message);
    }
  }

  const stations = await fetchFromOverpassOSM(latitude, longitude, radiusMeters);
  return { stations, provider: 'OpenStreetMap Overpass API' };
};
