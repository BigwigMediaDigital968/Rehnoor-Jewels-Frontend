// Home page "Watch & Shop" section — reels and tagged products come from
// the static file app/data/reels.ts

import { REELS } from "@/app/data/reels";
import ReelsCarousel from "./ReelsCarousel";

export default function ReelsSection() {
  if (REELS.length === 0) return null;
  return <ReelsCarousel reels={REELS} />;
}
