"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import mini from "../../supabase/catalog-demo/images/lumen-mini.png";
import sport from "../../supabase/catalog-demo/images/cadru-sport.png";
import atlas from "../../supabase/catalog-demo/images/atlas-view.png";

const slides = [
  {
    image: mini,
    category: "Fotografie",
    alt: "Dronă albă compactă cu o cameră frontală",
  },
  {
    image: sport,
    category: "Filmare",
    alt: "Dronă sport cu elice protejate și cameră de acțiune",
  },
  {
    image: atlas,
    category: "Inspecții",
    alt: "Dronă portocalie de inspecție cu două obiective",
  },
];
export function Showcase({ categories }: { categories: string[] }) {
  const [i, set] = useState(0);
  const { image, category, alt } = slides[i];
  const filtered = categories.includes(category);
  return (
    <section
      className="scene showcase"
      aria-label="Utilizări ale dronelor"
      aria-roledescription="carusel"
    >
      <Image
        key={category}
        src={image}
        alt={alt}
        priority={i === 0}
        sizes="(max-width:800px) 94vw, 590px"
      />
      <div className="frame-index">
        <b>0{i + 1} / 03</b> · Imagine ilustrativă
      </div>
      <div className="show-controls">
        <div aria-live="polite">
          <Link
            href={
              filtered
                ? "/drone?filter=" + encodeURIComponent(category)
                : "/drone"
            }
            aria-label={
              filtered
                ? "Drone pentru " + category.toLowerCase()
                : "Vezi catalogul de drone"
            }
          >
            {category}
            <ArrowUpRight size={18} />
          </Link>
        </div>
        <button
          aria-label="Imaginea precedentă"
          onClick={() => set((i + slides.length - 1) % slides.length)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label="Imaginea următoare"
          onClick={() => set((i + 1) % slides.length)}
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
