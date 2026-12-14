import HeroSection from "@/app/component/website/Herosection";
import CategoriesSection from "@/app/component/website/Categoriessection";
import BestsellersSection from "@/app/component/website/Bestsellerssection";
import BrandStorySection from "@/app/component/website/Brandstorysection";
import TestimonialsSection from "@/app/component/website/Testimonialssection";
import InstagramSection from "@/app/component/website/Instagramsection";
import ReelsSection from "@/app/component/website/reels/ReelsSection";
import ProductGridCarousel from "./component/website/Productgridcarousel";
import GoldPriceScroll from "./component/shared/GoldPriceScroll";
import HomeBlogSection from "./component/website/Homeblogsection";
import Stats from "./component/Stats";
import MenWomen from "./component/website/MenWomen";
import FAQs from "./component/website/FAQ";
import { homeFAQProps } from "./data/Faqdata";
import WhyChoose from "./component/website/WhyChoose";
import PopularSearch from "./component/website/PopularSearch";

import type { Metadata } from "next";
import Script from "next/script";
import OfferPopups, { OfferSlide } from "./component/website/OfferPopups.tsx";
import OfferPopup from "./component/website/OfferPopups.tsx";
import ChristmasSaleBanner from "./component/offers/OfferBanner";

export const metadata: Metadata = {
  title: "Shop Gold Plated Jewellery & One Gram Gold Jewellery ",
  description:
    "Explore Rehnoor Jewels' stunning collection of gold plated jewellery and one gram gold jewellery. Elegant designs, lasting shine - shop the latest styles today.",
  keywords: [
    "gold plated jewellery",
    "one gram gold jewellery",
    "imitation jewellery",
    "affordable gold jewellery",
    "rehnoor jewels",
  ],
  openGraph: {
    title: "Shop Gold Plated Jewellery & One Gram Gold Jewellery",
    description:
      "Explore Rehnoor Jewels' stunning collection of gold plated jewellery and one gram gold jewellery. Elegant designs, lasting shine - shop the latest styles today.",
    url: "https://www.rehnoorjewels.com/",
    images:
      "https://res.cloudinary.com/daw7tql02/image/upload/v1777545331/rehnoor-jewels-svg-logo_fsgs8y.svg",
    siteName: "Rehnoor Jewels",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shop Gold Plated Jewellery & One Gram Gold Jewellery",
    description:
      "Explore Rehnoor Jewels' stunning collection of gold plated jewellery and one gram gold jewellery.",
    images:
      "https://res.cloudinary.com/daw7tql02/image/upload/v1777545331/rehnoor-jewels-svg-logo_fsgs8y.svg",
  },

  alternates: {
    canonical: "https://www.rehnoorjewels.com/",
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://www.rehnoorjewels.com/#website",
  url: "https://www.rehnoorjewels.com/",
  name: "Rehnoor Jewels",
  description:
    "Shop gold plated jewellery and one gram gold jewellery collections for men and women.",
  publisher: {
    "@id": "https://www.rehnoorjewels.com/#organization",
  },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate:
        "https://www.rehnoorjewels.com/products?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

const ACTIVE_PROMOTIONS: OfferSlide[] = [
  // {
  //   id: "promo-rings",
  //   imgSrc: "/ring2.png", // Replace with your target asset pathway
  //   alt: "Special Offer on Luxury Gold Plated Customization Rings Collection",
  //   link: "/collections/gold-plated-rings-for-women",
  //   coupons: ["BUY3GET2FREE", "BUY2GET1FREE"],
  // },
  // {
  //   id: "promo-earrings",
  //   imgSrc: "/Earring2.png",
  //   alt: "Bespoke One Gram Gold Layered Architectural Earring Articles Offer",
  //   link: "/collections/gold-plated-earrings-for-women",
  //   coupons: ["BUY3GET2FREE", "REHNOOR10"],
  // },
];

const reviewSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://www.rehnoorjewels.com/#organization",
  name: "Rehnoor Jewels",
  url: "https://www.rehnoorjewels.com/",
  logo: "https://www.rehnoorjewels.com/logo.png",
};

export default function HomePage() {
  return (
    <>
      {/* Website Schema */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema),
        }}
      />

      <Script
        id="org-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Rehnoor Jewels",
            url: "https://www.rehnoorjewels.com/",
            logo: "https://www.rehnoorjewels.com/logo.png", // update if needed
            description:
              "Rehnoor Jewels redefines 1-gram gold jewellery - a fusion of heritage artistry and contemporary boldness.",
            contactPoint: {
              "@type": "ContactPoint",
              telephone: "+91-8448581529",
              contactType: "customer service",
              areaServed: "IN",
              availableLanguage: ["English", "Hindi"],
            },
            address: {
              "@type": "PostalAddress",
              streetAddress:
                "10722, 4th Floor, Street 13, Pratap Nagar, Near SBI Bank",
              addressLocality: "Delhi",
              postalCode: "110007",
              addressCountry: "IN",
            },
            sameAs: [
              "https://www.instagram.com/rehnoorjewels",
              "https://www.facebook.com/profile.php?id=61572567415162",
            ],
          }),
        }}
      />

      {/* FAQ Schema */}

      <Script
        id="faq-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: homeFAQProps.items.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          }),
        }}
      />

      {/* Review Schema */}
      <Script
        id="review-schema"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(reviewSchema),
        }}
      />

      {/* Page Component */}
      {/* <GoldPriceScroll /> */}
      <main>
        <OfferPopup slides={ACTIVE_PROMOTIONS} delaySeconds={2} />
        <HeroSection />
        <ChristmasSaleBanner/>
        {/* <CategoriesSection /> */}
        {/* <BestsellersSection /> */}
        <MenWomen />
        <Stats />
        <ProductGridCarousel />
        <ReelsSection />
        <BrandStorySection />
        <TestimonialsSection />
        <WhyChoose />
        <HomeBlogSection />
        {/* <InstagramSection /> */}
        <FAQs {...homeFAQProps} />
        {/* <PopularSearch /> */}
      </main>
    </>
  );
}
