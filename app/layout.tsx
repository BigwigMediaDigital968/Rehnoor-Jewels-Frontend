import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans, Cinzel } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import Footer from "./component/website/Footer";
import DiscountPopup, {
  FloatingOfferBadge,
} from "./component/shared/DiscountPopup";
import NavbarNew from "./component/website/NavbarNew";
import Script from "next/script";
import { isFastCheckout } from "./lib/checkoutMode";
import RecentlyViewedFloating from "./products/[slug]/component/RecentlyViewedFloating";
import ScrollToTop from "./component/ScrollToTop";
import { Suspense } from "react";
import { CartDrawerWrapper } from "./component/website/cart/Cartdrawerwrapper";
import OfferMarquee from "./component/shared/OfferMarquee";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-display", // ✅ matches var(--font-display) in CSS
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
  variable: "--font-accent",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Rehnoor Jewels | Gold Reimagined",
    template: "%s | Rehnoor Jewels",
  },
  description:
    "Explore Rehnoor Jewels' stunning collection of gold plated jewellery and one gram gold jewellery. Elegant designs, lasting shine - shop the latest styles today.",
  keywords: [
    "men's jewellery",
    "gold jewellery India",
    "men's gold chain",
    "men's kada",
    "men's bracelet",
    "Rehnoor Jewels",
  ],
  icons: {
    icon: "/logo-green-bg.png",
  },
  authors: [{ name: "Rehnoor Jewels" }],
  creator: "Rehnoor Jewels",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.rehnoorjewels.com",
    siteName: "Rehnoor Jewels",
    title: "Rehnoor Jewels - Gold Reimagined",
    description: "India's premier destination for men's gold jewellery",
  },
  robots: { index: true, follow: true },
  verification: {
    google: "xZ5KrWq2226rPvsPhIi-8jMOjyaqb_qBk9Mb5_SCz4E",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#003720",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      // next/font injects --font-display, --font-body, --font-accent as CSS vars on <html>
      className={`${cormorant.variable} ${dmSans.variable} ${cinzel.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Shiprocket Checkout Stylesheet (fast-checkout mode only) */}
        {isFastCheckout && (
          <link
            rel="stylesheet"
            href="https://checkout-ui.shiprocket.com/assets/styles/shopify.css"
          />
        )}

        <Script id="wigzo-mapper" strategy="afterInteractive">
          {`
            (function(w,i,g,z,o){
              var a,m;w['WigzoObject']=o;w[o]=w[o]||function(){
                (w[o].q=w[o].q||[]).push(arguments)
              },w[o].l=1*new Date();
              w[o].h=z;a=i.createElement(g);
              m=i.getElementsByTagName(g)[0];a.async=1;a.src=z;
              m.parentNode.insertBefore(a,m)
            })(window,document,'script','//app.wigzo.com/wigzo.compressed.js','wigzo');
            
            wigzo('configure', 'cP-P6m4nRLGHVCBD54CAVg');
          `}
        </Script>
      </head>

      <body className="antialiased">
        {/* <!-- Google Tag Manager --> */}
        <script>{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-TLBLWL73');`}</script>
        {/* <!-- End Google Tag Manager --> */}

        {/* Microsoft Clarity */}
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
    (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "wios29204d");
  `}
        </Script>

        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>

        {/* <DiscountPopup offerKey="welcome" /> */}
        {/* <FloatingOfferBadge offerKey="welcome" /> */}

        <CartDrawerWrapper />
        <OfferMarquee />

        <NavbarNew />
        {children}

        {/* <RecentlyViewedFloating /> */}
        <Footer />
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              background: "#003720",
              color: "#fcc151",
              fontFamily: "var(--font-accent), Cinzel, Georgia, serif",
              fontSize: "0.7rem",
              letterSpacing: "0.1em",
              border: "1px solid rgba(252,193,81,0.3)",
            },
          }}
        />

        {/* Shiprocket fast checkout: domain identifier + SDK (fast-checkout mode only) */}
        {isFastCheckout && (
          <>
            <input
              type="hidden"
              value={process.env.NEXT_PUBLIC_SELLER_DOMAIN || "rehnoorjewels.com"}
              id="sellerDomain"
            />
            <Script
              src="https://checkout-ui.shiprocket.com/assets/js/channels/shopify.js"
              strategy="lazyOnload"
            />
          </>
        )}
      </body>
    </html>
  );
}
