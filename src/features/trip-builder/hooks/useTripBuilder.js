import { useContext } from 'react';
import { TripBuilderContext } from '../context/TripBuilderContext.jsx';

export function useTripBuilder() {
  const ctx = useContext(TripBuilderContext);
  if (!ctx) throw new Error('useTripBuilder must be used within TripBuilderProvider');
  return ctx;
}
