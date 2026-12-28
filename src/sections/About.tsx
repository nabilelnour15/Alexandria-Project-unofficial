import { Link } from "react-router-dom";
import SourceChip from "@/components/SourceChip";
import { newsImages } from "@/data/newsImages";
import { PhotoCredit } from "./news/NewsCard";
import AboutHero from "./about/AboutHero";
import CityInBrief from "./about/CityInBrief";
import Chronicle from "./about/Chronicle";
import ThemeExplorer from "./about/ThemeExplorer";
import AboutClosing from "./about/AboutClosing";

const corniche = newsImages.corniche;

/** Home-page teaser: the Corniche from edge to edge, then the city in two short notes. */
function AboutTeaser() {
  return (
    <section aria-labelledby="about-teaser-title" className="bg-limestone-wash pb-16 md:pb-24">
      <figure>
        <img
          loading="lazy"
          decoding="async"
          src={corniche.src}
          alt={corniche.alt}
          width={corniche.width}
          height={corniche.height}
          className="h-[clamp(15rem,40vw,34rem)] w-full object-cover"
        />
        <figcaption className="alex-container pt-2 text-xs text-ink-soft">
          <PhotoCredit image={corniche} />
        </figcaption>
      </figure>
      <div className="alex-container mt-12 grid gap-10 md:mt-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <h2 id="about-teaser-title" className="text-ink">The timeless pearl</h2>
          <p className="mt-4 max-w-[65ch] text-pretty text-lg text-ink-soft">
            Twenty-three centuries of history, culture and coastal life in Egypt's main Mediterranean city.
          </p>
          <Link to="/about" className="alex-btn-primary mt-8">
            Discover history
          </Link>
        </div>
        <div className="lg:col-span-7">
          <div className="grid gap-8 border-t-2 border-gold pt-6 sm:grid-cols-2">
            <div>
              <h3 className="text-2xl text-ink">A gateway to civilizations</h3>
              <p className="mt-2 max-w-[65ch] text-pretty leading-[1.75] text-ink-soft">
                Founded by Alexander the Great in 331 BCE
                <SourceChip factId="foundingYear" className="ml-1 text-ink-soft" />, Alexandria was a centre of
                learning and sea trade for centuries, mixing Greek, Roman and Egyptian traditions.
              </p>
            </div>
            <div>
              <h3 className="text-2xl text-ink">A Mediterranean city</h3>
              <p className="mt-2 max-w-[65ch] text-pretty leading-[1.75] text-ink-soft">
                Today it is Egypt's second city and main port, home to the Bibliotheca Alexandrina and a long
                seafront Corniche.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function About({ isTeaser = false }: { isTeaser?: boolean }) {
  if (isTeaser) return <AboutTeaser />;

  return (
    <>
      <AboutHero />
      <CityInBrief />
      <Chronicle />
      <ThemeExplorer />
      <AboutClosing />
    </>
  );
}
