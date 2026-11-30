import { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  MapPin,
  Search,
  PhoneCall,
  Navigation,
  Star,
  Filter,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { saveOfflineCache } from '../utils/offlineSafety';

export default function NearbyPolicePage() {
  const { user, refreshUser } = useAuth();

  const [stations, setStations] = useState([]);
  const [center, setCenter] = useState(null);
  const [provider, setProvider] = useState('');
  const [manualQuery, setManualQuery] = useState('');
  const [radiusKm, setRadiusKm] = useState(5);
  const [sortBy, setSortBy] = useState('nearest');
  const [hasContactOnly, setHasContactOnly] = useState(false);
  const [selectedStation, setSelectedStation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const fetchByCoords = useCallback(
    async (lat, lng) => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/police/nearby', {
          params: { lat, lng, radiusKm, hasContactOnly },
        });
        setStations(data.data.stations || []);
        setCenter(data.data.center);
        setProvider(data.data.provider);
        if (data.data.stations?.length) {
          setSelectedStation(data.data.stations[0]);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load nearby police stations.');
      } finally {
        setLoading(false);
      }
    },
    [radiusKm, hasContactOnly]
  );

  const handleUseMyGPS = () => {
    setError('');
    if (!navigator.geolocation) {
      return setError('Geolocation is unsupported. Please search your city or area manually below.');
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchByCoords(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setLoading(false);
        setError(
          err.code === 1
            ? 'Location permission denied. Enter your city, locality, or address manually below.'
            : `GPS error: ${err.message}. You can search manually below.`
        );
      },
      { enableHighAccuracy: true, timeout: 9000 }
    );
  };

  useEffect(() => {
    // Try automatic GPS lookup on mount if permitted; gracefully let user search manually if denied
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          if (res.state === 'granted') handleUseMyGPS();
        })
        .catch(() => null);
    }
  }, []);

  const handleManualSearch = async (e) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/police/nearby', {
        params: { query: manualQuery.trim(), radiusKm, hasContactOnly },
      });
      setStations(data.data.stations || []);
      setCenter(data.data.center);
      setProvider(data.data.provider);
      if (data.data.stations?.length) {
        setSelectedStation(data.data.stations[0]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Manual location lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePreferred = async (station) => {
    setSavedNotice('');
    try {
      await api.post('/police/preferred', station);
      saveOfflineCache({ preferredPoliceStation: station });
      await refreshUser();
      setSavedNotice(`Saved "${station.name}" as your Preferred Police Station.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save preferred station.');
    }
  };

  const displayedStations = [...stations].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    return a.distanceKm - b.distanceKm;
  });

  const activeMapLat = selectedStation?.latitude ?? center?.latitude;
  const activeMapLng = selectedStation?.longitude ?? center?.longitude;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 text-[#00B8FF]" />
            <span>Nearby Police Stations</span>
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">
            Locate verified nearby police stations via GPS or manual location search with direct navigation links.
          </p>
        </div>

        <button
          onClick={handleUseMyGPS}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00E5A8] to-[#00B8FF] text-[#080D19] text-sm font-semibold cursor-pointer"
        >
          <MapPin className="w-4 h-4" />
          <span>Use Current GPS Location</span>
        </button>
      </div>

      {/* Preferred Police Station Banner */}
      {user?.preferredPoliceStation?.name && (
        <div className="glass-card-glow rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 border border-[#00E5A8]/35">
          <div className="flex items-center gap-3">
            <Star className="w-5 h-5 text-[#FFB020] shrink-0" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#00E5A8] font-semibold">
                Saved Preferred Police Station
              </p>
              <p className="text-sm font-bold text-[#F8FAFC]">{user.preferredPoliceStation.name}</p>
              <p className="text-xs text-[#94A3B8]">{user.preferredPoliceStation.address}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.preferredPoliceStation.phone && (
              <a
                href={`tel:${user.preferredPoliceStation.phone}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00E5A8]/15 text-[#00E5A8] text-xs font-semibold"
              >
                <PhoneCall className="w-3.5 h-3.5" /> {user.preferredPoliceStation.phone}
              </a>
            )}
            {user.preferredPoliceStation.mapsUrl && (
              <a
                href={user.preferredPoliceStation.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00B8FF]/15 text-[#00B8FF] text-xs font-semibold"
              >
                <Navigation className="w-3.5 h-3.5" /> Navigate
              </a>
            )}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <form onSubmit={handleManualSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="Manual location search (e.g., Connaught Place New Delhi, Indiranagar Bengaluru)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#080D19] border border-white/10 text-sm focus:outline-none focus:border-[#00B8FF]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#141F32] border border-[#00B8FF]/40 text-[#00B8FF] text-sm font-semibold hover:bg-[#00B8FF]/10 cursor-pointer"
          >
            {loading ? 'Searching...' : 'Search Area'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2 text-[#94A3B8]">
            <Filter className="w-3.5 h-3.5 text-[#00E5A8]" />
            <span>Radius:</span>
            {[2, 5, 10, 20].map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setRadiusKm(km)}
                className={`px-2.5 py-1 rounded-full border cursor-pointer ${
                  radiusKm === km
                    ? 'bg-[#00E5A8]/15 border-[#00E5A8] text-[#00E5A8]'
                    : 'bg-[#080D19] border-white/10 text-[#94A3B8]'
                }`}
              >
                {km} km
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[#94A3B8]">
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-[#080D19] border border-white/10 text-[#F8FAFC]"
            >
              <option value="nearest">Nearest First</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={hasContactOnly}
              onChange={(e) => setHasContactOnly(e.target.checked)}
              className="accent-[#00E5A8] w-4 h-4"
            />
            <span>Available Contact Info Only</span>
          </label>
        </div>

        {provider && (
          <p className="text-[11px] text-[#64748B]">
            Data Source: <strong className="text-[#94A3B8]">{provider}</strong> — Only verified directory fields are displayed; missing phone numbers are never invented.
          </p>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FF4757]/12 border border-[#FF4757]/40 text-xs text-[#FF4757] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-[#00E5A8]/12 border border-[#00E5A8]/40 text-xs text-[#00E5A8] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Map + Station List */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Map Interface */}
        <div className="lg:col-span-2 lg:sticky lg:top-24 self-start glass-card rounded-2xl overflow-hidden flex flex-col h-[380px]">
          <div className="px-4 py-3 bg-[#101827] border-b border-white/10 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F8FAFC]">
              {selectedStation ? selectedStation.name : 'Map View'}
            </span>
            {activeMapLat && (
              <span className="font-mono text-[#00E5A8]">
                {activeMapLat.toFixed(4)}, {activeMapLng.toFixed(4)}
              </span>
            )}
          </div>
          {activeMapLat && activeMapLng ? (
            <iframe
              title="Nearby Police Station Map"
              className="w-full flex-1 min-h-[300px] border-0 grayscale-[25%] contrast-[1.08]"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${activeMapLng - 0.025}%2C${
                activeMapLat - 0.02
              }%2C${activeMapLng + 0.025}%2C${activeMapLat + 0.02}&layer=mapnik&marker=${activeMapLat}%2C${activeMapLng}`}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-[#94A3B8]">
              <MapPin className="w-8 h-8 text-[#00B8FF] mb-2" />
              <p>Click &ldquo;Use Current GPS Location&rdquo; or search a locality above to render nearby police stations on the map.</p>
            </div>
          )}
        </div>

        {/* Stations List */}
        <div className="lg:col-span-3 space-y-3">
          {displayedStations.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center text-sm text-[#94A3B8]">
              {loading
                ? 'Querying authorized location service for police stations...'
                : 'No police stations loaded yet. Grant GPS permission or search a city/locality manually.'}
            </div>
          ) : (
            displayedStations.map((st) => {
              const isSelected = selectedStation?.placeId === st.placeId;
              return (
                <div
                  key={st.placeId}
                  onClick={() => setSelectedStation(st)}
                  className={`glass-card rounded-2xl p-4 sm:p-5 cursor-pointer transition border ${
                    isSelected ? 'border-[#00E5A8]/60 bg-[#141F32]' : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-[#F8FAFC]">{st.name}</h3>
                      <p className="text-xs text-[#94A3B8] mt-1">{st.address}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#00B8FF]/15 text-[#00B8FF] text-xs font-mono font-semibold">
                      {st.distanceKm} km
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      {st.phone ? (
                        <a
                          href={`tel:${st.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00E5A8]/15 text-[#00E5A8] text-xs font-semibold hover:bg-[#00E5A8]/25"
                        >
                          <PhoneCall className="w-3.5 h-3.5" /> Call {st.phone}
                        </a>
                      ) : (
                        <span className="text-xs text-[#64748B] px-2 py-1">
                          Phone number not listed
                        </span>
                      )}

                      <a
                        href={st.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00B8FF]/15 text-[#00B8FF] text-xs font-semibold hover:bg-[#00B8FF]/25"
                      >
                        <Navigation className="w-3.5 h-3.5" /> Navigate
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSavePreferred(st);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-[#FFB020]/15 text-xs text-[#CBD5E1] hover:text-[#FFB020] cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" /> Save Preferred
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
