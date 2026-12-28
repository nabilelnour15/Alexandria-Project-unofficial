import { Link } from 'react-router-dom';
import { projectsData } from '../data/projectsData';
import { newsImages } from '../data/newsImages';
import PhotoCredit from '../components/PhotoCredit';
import SourceChip from '../components/SourceChip';
import StageLine from './projects/StageLine';

const tram = newsImages['raml-tram'];

const SECTIONS = [
  { href: '#ledger', label: 'Stage by stage' },
  { href: '#funding', label: 'Who is paying' },
  { href: '#projects', label: 'The projects' },
  { href: '#vision-2030', label: 'Vision 2030' },
];

export default function ProjectsHero({
  headingLevel = 2,
}: {
  /** 1 on the Projects page; 2 when embedded in another page (e.g. Home) */
  headingLevel?: 1 | 2;
}) {
  const { hero } = projectsData;
  const isPage = headingLevel === 1;
  const Heading = isPage ? 'h1' : 'h2';

  return (
    <section
      aria-labelledby="projects-hero-title"
      className={isPage ? 'bg-limestone-wash pb-20 pt-32 md:pb-28 md:pt-40' : 'alex-section bg-limestone-wash'}
    >
      <div className={`alex-container grid items-start lg:grid-cols-12 ${isPage ? 'gap-12 lg:gap-16' : 'gap-10'}`}>
        <div className={isPage ? 'lg:col-span-7' : 'flex flex-col gap-6 md:flex-row md:items-end md:justify-between lg:col-span-12'}>
          <div className={isPage ? undefined : 'max-w-2xl'}>
          <Heading
            id="projects-hero-title"
            className={
              isPage
                ? 'text-[clamp(2.5rem,1.5rem+4vw,5rem)] leading-[1.02] text-ink'
                : 'text-3xl leading-[1.08] text-ink md:text-4xl'
            }
          >
            {hero.title}
          </Heading>
          <p className={`max-w-xl text-pretty ${isPage ? 'mt-6 text-xl leading-relaxed text-ink' : 'mt-3 text-lg text-ink-soft'}`}>
            {hero.subtitle}
          </p>
          {isPage && <p className="mt-6 max-w-[60ch] text-pretty leading-[1.75] text-ink-soft">{hero.summary}</p>}
          </div>

          {isPage ? (
            <nav aria-label="On this page" className="mt-10">
              <ul className="flex flex-wrap gap-x-8 gap-y-3">
                {SECTIONS.map((s) => (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      className="rounded-sm border-b border-gold pb-1 text-sm font-semibold text-sea transition-colors hover:border-ink hover:text-ink"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <Link to="/projects" className="alex-btn-primary shrink-0">
              See every project
            </Link>
          )}
        </div>

        {isPage ? (
          <dl className="grid grid-cols-2 gap-x-8 gap-y-10 lg:col-span-5 lg:mt-3">
            {hero.stats.map((stat) => (
              <div key={stat.label} className="border-t-2 border-gold pt-4">
                <dt className="text-sm text-ink-soft">{stat.label}</dt>
                <dd className="mt-2 font-display text-4xl font-semibold tabular-nums leading-none text-ink md:text-5xl">
                  {stat.value}
                  {stat.factId && <SourceChip factId={stat.factId} className="ml-1 text-ink-soft" />}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="lg:col-span-12">
            <h3 className="mb-6 text-xl text-ink">Where each project stands</h3>
            <StageLine />
          </div>
        )}

        {isPage && (
          <figure className="lg:col-span-12">
            <img
              src={tram.src}
              alt={tram.alt}
              width={tram.width}
              height={tram.height}
              decoding="async"
              className="aspect-[4/3] w-full rounded-lg object-cover object-[50%_60%] outline outline-1 -outline-offset-1 outline-black/10 sm:aspect-[5/2]"
            />
            <figcaption className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-ink-soft">
              The old Raml tram, stopped in 2026 while its line is rebuilt.
              <PhotoCredit credit={tram} />
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
