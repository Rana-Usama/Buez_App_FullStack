import * as Clarity from "@microsoft/react-native-clarity";
import * as Sentry from "@sentry/react-native";

import { observabilityConfig } from "./config";
import {
  AnalyticsConsent,
  loadAnalyticsConsent,
  subscribeAnalyticsConsent,
} from "./consent";

// Recording is paused on these screens (stable keys from screens.ts). The RN SDK
// has no per-view masking, so sensitive screens are excluded entirely.
const SENSITIVE_SCREENS = new Set<string>([
  "login",
  "signup",
  "otp_input",
  "forgot_password",
  "set_new_password",
  "change_password",
  "email_verification",
  "edit_profile",
  "profile",
  "top_rated_user_profile",
  "subscription",
  "subscription_v2",
  "upgrade_plan",
  "chat",
  "group_chat",
  "group_details",
  "messages",
  "location",
  "instagram_login_web_view",
  "facebook_login_web_view",
]);

let initialised = false;
let sdkStarted = false;
let consented = false;
let paused = false;
let screen: string | undefined;
let userId: string | null = null;

const ignore = (promise: Promise<unknown>): void => {
  promise.catch(() => {});
};

const shouldCapture = (): boolean =>
  consented && !!screen && !SENSITIVE_SCREENS.has(screen);

const linkSessionToSentry = async (): Promise<void> => {
  try {
    const url = await Clarity.getCurrentSessionUrl();
    if (!url) return;
    Sentry.setContext("clarity", { session_url: url });
    if (url.length <= 200) Sentry.setTag("clarity_session_url", url);
  } catch {
    // Linking is best-effort.
  }
};

const unlinkSessionFromSentry = (): void => {
  Sentry.setContext("clarity", null);
  Sentry.setTag("clarity_session_url", undefined);
};

const onSessionStarted = (): void => {
  if (!consented) return;
  if (userId) ignore(Clarity.setCustomUserId(userId));
  if (shouldCapture()) ignore(Clarity.setCurrentScreenName(screen!));
  linkSessionToSentry();
};

// The SDK is only initialised after consent AND on a non-sensitive screen,
// so nothing is captured before the user has agreed.
const startSdk = (): void => {
  sdkStarted = true;
  Clarity.initialize(observabilityConfig.clarity.projectId, {
    logLevel: __DEV__ ? Clarity.LogLevel.Warning : Clarity.LogLevel.None,
  });
  Clarity.setOnSessionStartedCallback(onSessionStarted);
  ignore(Clarity.consent(false, true));
  if (userId) ignore(Clarity.setCustomUserId(userId));
  ignore(Clarity.setCurrentScreenName(screen!));
};

const sync = (): void => {
  if (!sdkStarted) {
    if (shouldCapture()) startSdk();
    return;
  }

  if (shouldCapture()) {
    if (paused) {
      paused = false;
      ignore(Clarity.resume());
    }
    ignore(Clarity.setCurrentScreenName(screen!));
    return;
  }

  ignore(Clarity.setCurrentScreenName(null));
  if (!paused) {
    paused = true;
    ignore(Clarity.pause());
  }
};

const applyConsent = (value: AnalyticsConsent | null): void => {
  const next = value === "granted";
  if (next === consented) return;
  consented = next;

  if (sdkStarted) {
    ignore(Clarity.consent(false, next));
    if (!next) unlinkSessionFromSentry();
  }
  sync();
};

export const isClarityEnabled = (): boolean => observabilityConfig.clarity.enabled;

export const initClarity = (): void => {
  if (initialised || !isClarityEnabled()) return;
  initialised = true;
  subscribeAnalyticsConsent(applyConsent);
  loadAnalyticsConsent().then(applyConsent);
};

export const clarityScreenChanged = (next: string): void => {
  screen = next;
  if (initialised) sync();
};

export const clarityIdentify = (uid: string): void => {
  userId = uid;
  if (sdkStarted && consented) ignore(Clarity.setCustomUserId(uid));
};

// Clarity can't unset a user id, so a logout starts a fresh session instead —
// the next user's activity never lands in the previous user's recording.
export const clarityClearIdentity = (): void => {
  userId = null;
  if (!sdkStarted || !consented) return;
  Clarity.startNewSession(() => {
    linkSessionToSentry();
  });
};

// Clarity events carry the NAME ONLY — never build names from ids or values.
export const clarityEvent = (name: string): void => {
  if (!sdkStarted || !consented) return;
  ignore(Clarity.sendCustomEvent(name));
};
