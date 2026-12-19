import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../../config/api.js';
import { tripBuilderService } from '../services/tripBuilderService.js';
import { TOTAL_STEPS, canProceed } from '../utils/validation.js';

export const TripBuilderContext = createContext(null);

const STORAGE_KEY = 'sltg.tripBuilder.data';
const STEP_KEY = 'sltg.tripBuilder.step';

const DEFAULT_DATA = {
  startingLocation: 'Kandy',
  destinationIds: [],
  placeIds: [],
  placeNames: [],
  durationDays: 2,
  activityIds: [],
  transportationId: null,
  adults: 2,
  children: 0,
  infants: 0,
  preferences: [],
  budgetAmount: null,
  budgetCurrency: 'USD',
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  customerCountry: '',
  preferredDate: '',
  additionalRequirements: '',
};

function loadInitialData(fromTour) {
  if (fromTour) return { ...DEFAULT_DATA };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DATA };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_DATA, ...parsed };
  } catch {
    return { ...DEFAULT_DATA };
  }
}

function loadInitialStep() {
  try {
    const raw = localStorage.getItem(STEP_KEY);
    let n = parseInt(raw, 10);
    if (isNaN(n)) return 1;
    // v2: Steps 1+2 merged, Duration folded in (10 -> 8 steps).
    // One-time remap of a step saved by the old wizard.
    if (localStorage.getItem('sltg.tripBuilder.v') !== '2') {
      n = n >= 4 ? n - 2 : 1;
      localStorage.setItem('sltg.tripBuilder.v', '2');
      localStorage.setItem(STEP_KEY, String(n));
    }
    if (n >= 1 && n <= TOTAL_STEPS) return n;
    return 1;
  } catch {
    return 1;
  }
}

export function TripBuilderProvider({ children }) {
  const [searchParams] = useSearchParams();
  const fromTour = searchParams.get('from_tour');

  const [data, setData] = useState(() => loadInitialData(fromTour));
  const [currentStep, setCurrentStep] = useState(loadInitialStep);
  const [estimate, setEstimate] = useState(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [focusPlace, setFocusPlace] = useState(() => {
    try {
      const f = localStorage.getItem('sltg.tripBuilder.focus');
      if (f) { localStorage.removeItem('sltg.tripBuilder.focus'); return Number(f) || f; }
    } catch { /* ignore */ }
    return null;
  });

  const [destinations, setDestinations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [transportation, setTransportation] = useState([]);
  const [lookupsLoading, setLookupsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get('/public/destinations', { params: { sort: 'sort_order', limit: 100 } }).then((r) => r.data.data),
      api.get('/public/activities').then((r) => r.data.data),
      api.get('/public/transportation-options').then((r) => r.data.data),
    ])
      .then(([d, a, t]) => {
        if (cancelled) return;
        setDestinations(d);
        setActivities(a);
        setTransportation(t);
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLookupsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!fromTour) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await api.get('/public/tours/' + fromTour);
        if (cancelled) return;
        const tour = r.data.data;
        setData((d) => ({
          ...d,
          startingLocation: tour.startingLocation || d.startingLocation,
          durationDays: tour.durationDays || d.durationDays,
          destinationIds: (tour.destinations || []).map((x) => x.id),
          activityIds: (tour.activities || []).map((x) => x.id),
        }));
      } catch {
        // invalid slug — ignore
      }
    })();
    return () => { cancelled = true; };
  }, [fromTour]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* quota */ }
  }, [data]);
  useEffect(() => {
    try { localStorage.setItem(STEP_KEY, String(currentStep)); } catch { /* quota */ }
  }, [currentStep]);

  const updateField = useCallback((key, value) => {
    setData((d) => ({ ...d, [key]: value }));
  }, []);

  const toggleArrayValue = useCallback((key, value) => {
    setData((d) => {
      const arr = Array.isArray(d[key]) ? d[key] : [];
      const idx = arr.indexOf(value);
      const next = idx === -1 ? [...arr, value] : arr.filter((v) => v !== value);
      return { ...d, [key]: next };
    });
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }, []);
  const prevStep = useCallback(() => {
    setCurrentStep((s) => Math.max(1, s - 1));
  }, []);
  const goToStep = useCallback((n) => {
    if (n >= 1 && n <= TOTAL_STEPS) setCurrentStep(n);
  }, []);

  const reset = useCallback(() => {
    setData({ ...DEFAULT_DATA });
    setCurrentStep(1);
    setEstimate(null);
    setEstimateError(null);
    setSubmitResult(null);
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(STEP_KEY); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const hasBase = data.startingLocation && data.destinationIds && data.destinationIds.length > 0 && data.durationDays >= 1;
    if (!hasBase) {
      setEstimate(null);
      setEstimateError(null);
      return;
    }
    const timer = setTimeout(async () => {
      setEstimateLoading(true);
      setEstimateError(null);
      try {
        const payload = {
          startingLocation: data.startingLocation,
          destinationIds: data.destinationIds,
          durationDays: Number(data.durationDays),
          adults: Number(data.adults) || 1,
          children: Number(data.children) || 0,
          infants: Number(data.infants) || 0,
          budgetCurrency: data.budgetCurrency || 'USD',
        };
        if (data.activityIds && data.activityIds.length > 0) payload.activityIds = data.activityIds;
        if (data.transportationId) payload.transportationId = data.transportationId;
        if (data.preferences && data.preferences.length > 0) payload.preferences = data.preferences;
        if (data.budgetAmount) payload.budgetAmount = Number(data.budgetAmount);
        const r = await tripBuilderService.estimate(payload);
        setEstimate(r);
      } catch (err) {
        setEstimate(null);
        setEstimateError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Estimate unavailable');
      } finally {
        setEstimateLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [
    data.startingLocation,
    data.destinationIds,
    data.durationDays,
    data.activityIds,
    data.transportationId,
    data.adults,
    data.children,
    data.infants,
    data.preferences,
    data.budgetAmount,
    data.budgetCurrency,
  ]);

  const submit = useCallback(async () => {
    setSubmitting(true);
    setEstimateError(null);
    try {
      const payload = {
        startingLocation: data.startingLocation,
        destinationIds: data.destinationIds,
        durationDays: Number(data.durationDays),
        adults: Number(data.adults) || 1,
        children: Number(data.children) || 0,
        infants: Number(data.infants) || 0,
        customerName: data.customerName.trim(),
        customerEmail: data.customerEmail.trim(),
        customerCountry: data.customerCountry.trim(),
        preferredDate: data.preferredDate,
      };
      if (data.activityIds && data.activityIds.length > 0) payload.activityIds = data.activityIds;
      if (data.transportationId) payload.transportationId = data.transportationId;
      if (data.preferences && data.preferences.length > 0) payload.preferences = data.preferences;
      if (data.budgetAmount) payload.budgetAmount = Number(data.budgetAmount);
      if (data.budgetCurrency) payload.budgetCurrency = data.budgetCurrency;
      if (data.customerPhone) payload.customerPhone = data.customerPhone;
      if (data.additionalRequirements) payload.additionalRequirements = data.additionalRequirements;
      if (data.placeNames && data.placeNames.length > 0) payload.selectedPlaces = data.placeNames;
      const r = await tripBuilderService.submit(payload);
      setSubmitResult(r);
      return r;
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Submission failed';
      setEstimateError(msg);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }, [data]);

  const value = useMemo(() => ({
    currentStep, goToStep, nextStep, prevStep,
    data, updateField, toggleArrayValue, reset,
    canProceed: (step) => canProceed(step, data),
    estimate, estimateLoading, estimateError,
    submitting, submitResult, submit,
    destinations, activities, transportation, lookupsLoading, focusPlace, setFocusPlace,
  }), [
    currentStep, goToStep, nextStep, prevStep,
    data, updateField, toggleArrayValue, reset,
    estimate, estimateLoading, estimateError,
    submitting, submitResult, submit,
    destinations, activities, transportation, lookupsLoading, focusPlace,
  ]);

  return <TripBuilderContext.Provider value={value}>{children}</TripBuilderContext.Provider>;
}
