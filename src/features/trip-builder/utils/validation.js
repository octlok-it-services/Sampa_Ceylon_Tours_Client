export const TOTAL_STEPS = 8;

export const STEP_LABELS = [
  'Start & Destinations',
  'Activities',
  'Transport',
  'Travelers',
  'Preferences',
  'Budget',
  'Your Info',
  'Review',
];

export function canProceed(step, data) {
  switch (step) {
    case 1: return !!(
      data.startingLocation &&
      data.startingLocation.trim() &&
      ((Array.isArray(data.placeIds) && data.placeIds.length >= 1) ||
        (Array.isArray(data.destinationIds) && data.destinationIds.length >= 1)) &&
      Number(data.durationDays) >= 1 &&
      Number(data.durationDays) <= 30
    );
    case 2: return true;
    case 3: return true;
    case 4: return Number(data.adults) >= 1;
    case 5: return true;
    case 6: return true;
    case 7: return !!(
      data.customerName &&
      data.customerName.trim() &&
      data.customerEmail &&
      data.customerEmail.trim() &&
      data.customerCountry &&
      data.customerCountry.trim() &&
      data.preferredDate
    );
    case 8: return true;
    default: return false;
  }
}

export function stepHint(step, data) {
  switch (step) {
    case 1:
      if (!data.startingLocation) return 'Pick where your trip starts.';
      if ((!data.placeIds || data.placeIds.length === 0) && (!data.destinationIds || data.destinationIds.length === 0)) return 'Tap your starting place and pick the places you love.';
      if (!(Number(data.durationDays) >= 1)) return 'Choose at least 1 day.';
      return '';
    case 4: return data.adults < 1 ? 'At least 1 adult is required.' : '';
    case 7: return 'Name, email, country and a preferred date are required.';
    default: return '';
  }
}
