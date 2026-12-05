// lib/wigzo.ts
// No-ops when tracking is switched off (see lib/tracking.ts).
import { isTrackingEnabled } from "./tracking";

declare global {
  interface Window {
    wigzo?: (...args: any[]) => void;
  }
}

export const wigzoIdentify = (userData: { email: string; phone?: string; fullName?: string }) => {
  if (isTrackingEnabled() && window.wigzo) {
    window.wigzo("identify", userData);
  }
};

export const wigzoTrack = (eventName: string, payload: Record<string, any>) => {
  if (isTrackingEnabled() && window.wigzo) {
    window.wigzo("track", eventName, payload);
  }
};