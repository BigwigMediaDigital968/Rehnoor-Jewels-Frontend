import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { productHref, type ReelCollection } from "@/app/data/reels";

// Card shown over a reel that features a whole collection.
export default function CollectionCard({
  collection,
}: {
  collection: ReelCollection;
}) {
  return (
    <Link
      href={productHref(collection.url)}
      className="group/c flex items-center gap-2.5 rounded-xl bg-white/95 p-1.5 pr-3 shadow-lg backdrop-blur-sm transition-colors hover:bg-white"
    >
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-(--rj-ivory)">
        {collection.image && (
          <Image
            src={collection.image}
            alt={collection.name}
            fill
            sizes="48px"
            className="object-cover"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 text-[12.5px] font-medium leading-snug text-(--rj-charcoal) group-hover/c:text-(--rj-emerald)">
          {collection.name}
        </p>
        <p className="mt-0.5 flex items-baseline gap-1.5 text-[11.5px]">
          {collection.fromPrice ? (
            <span className="text-(--rj-ash)">
              From{" "}
              <span className="font-semibold text-(--rj-emerald)">
                ₹{collection.fromPrice.toLocaleString("en-IN")}
              </span>
            </span>
          ) : null}
          <span className="font-cinzel text-[10px] font-bold uppercase tracking-wider text-(--rj-gold-dark)">
            Shop all
          </span>
        </p>
      </div>
      <ArrowRight
        size={15}
        className="shrink-0 text-(--rj-emerald) transition-transform group-hover/c:translate-x-0.5"
      />
    </Link>
  );
}
