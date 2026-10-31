import { useCallback, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";

export type AnalyticsConsent = "granted" | "denied";

const STORAGE_KEY = "analyticsConsent";

let current: AnalyticsConsent | null = null;
let loaded = false;
let loading: Promise<AnalyticsConsent | null> | null = null;
const listeners = new Set<(value: AnalyticsConsent | null) => void>();

const isConsent = (value: unknown): value is AnalyticsConsent =>
  value === "granted" || value === "denied";

export const loadAnalyticsConsent = (): Promise<AnalyticsConsent | null> => {
  if (loaded) return Promise.resolve(current);
  if (!loading) {
    loading = SecureStore.getItemAsync(STORAGE_KEY)
      .then((value) => (isConsent(value) ? value : null))
      .catch(() => null)
      .then((value) => {
        // A choice saved while the read was in flight wins.
        if (!loaded) {
          current = value;
          loaded = true;
        }
        return current;
      });
  }
  return loading;
};

export const saveAnalyticsConsent = async (value: AnalyticsConsent): Promise<void> => {
  current = value;
  loaded = true;
  listeners.forEach((listener) => listener(value));
  try {
    await SecureStore.setItemAsync(STORAGE_KEY, value);
  } catch (error) {
    console.warn("Failed to save analytics consent:", error);
  }
};

export const subscribeAnalyticsConsent = (
  listener: (value: AnalyticsConsent | null) => void,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useAnalyticsConsent = () => {
  const [consent, setConsentState] = useState<AnalyticsConsent | null>(current);
  const [isLoaded, setIsLoaded] = useState(loaded);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeAnalyticsConsent((value) => {
      if (active) setConsentState(value);
    });
    loadAnalyticsConsent().then((value) => {
      if (!active) return;
      setConsentState(value);
      setIsLoaded(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const setConsent = useCallback((value: AnalyticsConsent) => {
    saveAnalyticsConsent(value);
  }, []);

  return { consent, loaded: isLoaded, setConsent };
};
