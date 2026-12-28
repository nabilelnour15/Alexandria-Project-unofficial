import { Link } from 'react-router-dom';

/** The sections of the site, in the same order as the navbar. */
const INDEX = [
  { to: '/about', label: 'About', note: 'History, culture and the city in brief' },
  { to: '/visit', label: 'Visit', note: 'Sights, beaches and getting around' },
  { to: '/map', label: 'Map', note: 'Landmarks, districts and population' },
  { to: '/live', label: 'Live here', note: 'Services, bills and who to call' },
  { to: '/invest', label: 'Invest', note: 'The port, the free zone and key sectors' },
  { to: '/projects', label: 'Projects', note: 'What is being built, and who is paying' },
  { to: '/governor', label: 'Governance', note: 'The governor and the governorate' },
  { to: '/news', label: 'News', note: 'City stories, each with its source' },
];

/**
 * Signature element: the hero is an index of the city. The Corniche fills the top
 * with only enough shade for the title and navbar, and the sections of the site
 * sit below it on ink as a typographic table of contents.
 */
export default function Hero() {
  return (
    <header id="home" className="bg-ink text-white">
      <div className="relative flex min-h-[29rem] items-end overflow-hidden pb-10 pt-32 md:min-h-[min(38rem,70vh)] md:pb-14">
        <img
          src="/images/Alexandria-Corniche-alexandria.jpg"
          alt="The Corniche in Alexandria"
          width={1300}
          height={865}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Shade behind the text only: navbar at the top, title at the lower left. */}
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-ink/85 via-ink/60 to-transparent" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/55 to-transparent md:bg-gradient-to-r md:from-ink/80 md:via-ink/45 xl:via-ink/35" aria-hidden="true" />

        <div className="alex-container relative">
          {/* The English and Arabic names together form the page's single h1. */}
          <h1 className="text-white">
            <span className="block text-[clamp(4rem,1.5rem+10vw,8.5rem)] leading-[0.9] tracking-tight">Alexandria</span>
            <span lang="ar" dir="rtl" className="mt-3 block w-fit text-4xl font-semibold text-white md:text-5xl">
              الإسكندرية
            </span>
          </h1>
          <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-white md:text-xl">
            Twenty-three centuries on the Mediterranean, and a port city still being built.
          </p>
          <p className="mt-2 max-w-md text-pretty leading-relaxed text-white/90">
            An unofficial fan guide to the city's history, places to visit, investment and current projects.
          </p>
        </div>
      </div>

      <nav aria-label="Sections of this site" className="border-t-2 border-gold">
        <ul className="alex-container grid grid-cols-2 gap-x-5 py-4 sm:grid-cols-4 xl:grid-cols-8 xl:py-6">
          {INDEX.map((s) => (
            <li key={s.to}>
              <Link to={s.to} className="group block h-full rounded-sm py-3">
                <span className="block font-display text-2xl font-semibold leading-none text-white transition-colors group-hover:text-gold">
                  {s.label}
                </span>
                <span className="mt-2 block text-pretty text-sm leading-snug text-white/75">{s.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
