// placeCoords.js — coordinates for the Trip Map.
// Real lat/lng come from the destination record (Admin → Destinations);
// these fallbacks cover the main places by slug / start-location name.

export const PLACE_COORDS = {
  'colombo': { lat: 6.9271, lng: 79.8612 },
  'negombo': { lat: 7.2008, lng: 79.8737 },
  'katunayake': { lat: 7.1698, lng: 79.8841 },
  'kandy': { lat: 7.2906, lng: 80.6337 },
  'peradeniya': { lat: 7.2683, lng: 80.5963 },
  'peradeniya-botanical-gardens': { lat: 7.2683, lng: 80.5963 },
  'ambuluwawa': { lat: 7.0909, lng: 80.5453 },
  'sigiriya': { lat: 7.9570, lng: 80.7603 },
  'dambulla': { lat: 7.8567, lng: 80.6492 },
  'knuckles': { lat: 7.5417, lng: 80.7167 },
  'knuckles-mountain-range': { lat: 7.5417, lng: 80.7167 },
  'nuwara-eliya': { lat: 6.9497, lng: 80.7891 },
  'ella': { lat: 6.8667, lng: 81.0466 },
  'galle': { lat: 6.0329, lng: 80.2168 },
};

export const START_COORDS = {
  'kandy': { lat: 7.2906, lng: 80.6337 },
  'colombo': { lat: 6.9271, lng: 79.8612 },
  'negombo': { lat: 7.2008, lng: 79.8737 },
  'airport': { lat: 7.1698, lng: 79.8841 },
  'bandaranaike international airport': { lat: 7.1698, lng: 79.8841 },
  'katunayake': { lat: 7.1698, lng: 79.8841 },
  'galle': { lat: 6.0329, lng: 80.2168 },
  'ella': { lat: 6.8667, lng: 81.0466 },
  'nuwara eliya': { lat: 6.9497, lng: 80.7891 },
  'sigiriya': { lat: 7.9570, lng: 80.7603 },
  'dambulla': { lat: 7.8567, lng: 80.6492 },
};

function normKey(s) {
  return String(s || '').toLowerCase().trim();
}

// getCoords(destination) -> { lat, lng } | null
// getCoords(null, startName) -> coords for a Step-1 starting location name
export function getCoords(dest, startName) {
  if (dest) {
    const lat = parseFloat(dest.latitude);
    const lng = parseFloat(dest.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      return { lat, lng };
    }
    const bySlug = PLACE_COORDS[normKey(dest.slug)];
    if (bySlug) return bySlug;
    const byName = PLACE_COORDS[normKey(dest.name).replace(/\s+/g, '-')];
    if (byName) return byName;
    return null;
  }
  if (startName) {
    const key = normKey(startName);
    if (START_COORDS[key]) return START_COORDS[key];
    if (PLACE_COORDS[key.replace(/\s+/g, '-')]) return PLACE_COORDS[key.replace(/\s+/g, '-')];
    if (PLACE_COORDS[key]) return PLACE_COORDS[key];
  }
  return null;
}

export default getCoords;
