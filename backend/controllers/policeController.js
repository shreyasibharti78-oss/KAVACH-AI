import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { sendSuccess, sendError } from '../utils/response.js';
import {
  findNearbyPoliceStations,
  geocodeManualLocation,
  isGooglePlacesConfigured,
} from '../services/placesService.js';
import { logActivity } from '../utils/activityLogger.js';

export const getNearbyPolice = asyncHandler(async (req, res) => {
  const { lat, lng, query, radiusKm = 5, hasContactOnly } = req.query;

  let latitude = lat !== undefined ? Number(lat) : null;
  let longitude = lng !== undefined ? Number(lng) : null;
  let resolvedLocationLabel = '';

  if ((latitude === null || Number.isNaN(latitude)) && query) {
    const geo = await geocodeManualLocation(query);
    latitude = geo.latitude;
    longitude = geo.longitude;
    resolvedLocationLabel = geo.displayName;
  }

  if (
    latitude === null ||
    longitude === null ||
    Number.isNaN(latitude) ||
    Number.isNaN(longitude)
  ) {
    return sendError(
      res,
      'Provide GPS coordinates (lat, lng) or a manual location search query.',
      400
    );
  }

  const { stations, provider } = await findNearbyPoliceStations({
    latitude,
    longitude,
    radiusKm: Number(radiusKm) || 5,
  });

  const filtered =
    hasContactOnly === 'true' ? stations.filter((s) => Boolean(s.phone)) : stations;

  return sendSuccess(res, {
    stations: filtered,
    totalCount: filtered.length,
    center: { latitude, longitude, label: resolvedLocationLabel },
    provider,
    googlePlacesConfigured: isGooglePlacesConfigured(),
  });
});

export const savePreferredPoliceStation = asyncHandler(async (req, res) => {
  const { placeId, name, address, phone, latitude, longitude, mapsUrl } = req.body || {};
  if (!name) return sendError(res, 'Police station name is required.', 400);

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        preferredPoliceStation: {
          placeId: placeId || '',
          name,
          address: address || '',
          phone: phone || '',
          latitude: latitude ?? null,
          longitude: longitude ?? null,
          mapsUrl: mapsUrl || '',
        },
      },
    },
    { new: true }
  );

  await logActivity({
    userId: req.user._id,
    action: 'Account Settings',
    description: `Saved preferred police station: ${name}.`,
    status: 'Success',
  });

  return sendSuccess(
    res,
    { preferredPoliceStation: user.preferredPoliceStation },
    'Preferred police station saved.'
  );
});
