// app/lib/tracking.ts
//
// One switch for all marketing/analytics: Google Tag Manager (which loads the
// Meta Pixel), Wigzo and Microsoft Clarity, plus our own fbq / wigzo events.
//
// Default (build time):  NEXT_PUBLIC_TRACKING = "on" | "off"
//   unset → on in production builds, off in `next dev`.
// Per-browser override (any page, persists in localStorage):
//   ?rj_tracking=off   → stop tracking on this browser (e.g. for test orders on live)
//   ?rj_tracking=on    → force it on (e.g. to check the pixel in dev)
//   ?rj_tracking=reset → back to the default
//
// The decision is made once, before any tag loads, by TRACKING_BOOTSTRAP
// (inlined in app/layout.tsx), and stored on window.__rjTracking.

declare global {
  interface Window {
    __rjTracking?: boolean;
  }
}

export const TRACKING_DEFAULT_ON =
  process.env.NEXT_PUBLIC_TRACKING === "on"
    ? true
    : process.env.NEXT_PUBLIC_TRACKING === "off"
      ? false
      : process.env.NODE_ENV === "production";

const GTM_ID = "GTM-TLBLWL73";
const WIGZO_KEY = "cP-P6m4nRLGHVCBD54CAVg";
const CLARITY_ID = "wios29204d";

/** Inline script for <head>: decides on/off, then loads the tags only if on. */
export const TRACKING_BOOTSTRAP = `
(function(){
  var on = ${TRACKING_DEFAULT_ON ? "true" : "false"};
  try {
    var p = new URLSearchParams(location.search).get('rj_tracking');
    if (p === 'off' || p === 'on') localStorage.setItem('rj_tracking', p);
    if (p === 'reset') localStorage.removeItem('rj_tracking');
    var o = localStorage.getItem('rj_tracking');
    if (o === 'off') on = false;
    if (o === 'on') on = true;
  } catch (e) {}
  window.__rjTracking = on;
  if (!on) { console.info('[RJ] Tracking is OFF on this browser (GTM / Meta Pixel / Wigzo / Clarity not loaded). Use ?rj_tracking=on or ?rj_tracking=reset to change.'); return; }

  // Google Tag Manager (loads the Meta Pixel)
  (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
  'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
  })(window,document,'script','dataLayer','${GTM_ID}');

  // Wigzo
  (function(w,i,g,z,o){
    var a,m;w['WigzoObject']=o;w[o]=w[o]||function(){
      (w[o].q=w[o].q||[]).push(arguments)
    },w[o].l=1*new Date();
    w[o].h=z;a=i.createElement(g);
    m=i.getElementsByTagName(g)[0];a.async=1;a.src=z;
    m.parentNode.insertBefore(a,m)
  })(window,document,'script','//app.wigzo.com/wigzo.compressed.js','wigzo');
  wigzo('configure', '${WIGZO_KEY}');

  // Microsoft Clarity
  (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window, document, "clarity", "script", "${CLARITY_ID}");
})();
`;

/** True only when tracking was switched on for this page load. */
export function isTrackingEnabled(): boolean {
  return typeof window !== "undefined" && window.__rjTracking === true;
}
