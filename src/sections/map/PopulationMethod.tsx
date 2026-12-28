const LINK = 'rounded-sm text-sea underline underline-offset-2 hover:text-ink';

const Source = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
    {children}
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

/** Plain account of which figures are official and how the small-area ones were made. */
export default function PopulationMethod() {
  return (
    <section aria-labelledby="method-title" className="mt-16 max-w-3xl border-t border-limestone pt-10">
      <h2 id="method-title" className="text-3xl text-ink">
        How far to trust these numbers
      </h2>
      <div className="mt-4 space-y-4 text-pretty leading-[1.75] text-ink-soft">
        <p>
          <strong className="text-ink">Districts are official.</strong> The 2017 figures are census counts. The 2023 figures are
          estimates by CAPMAS, Egypt's statistics agency, read from{' '}
          <Source href="https://www.citypopulation.de/en/egypt/admin/02__al_iskandariyah/">City Population</Source>. They add up
          to the governorate total.
        </p>
        <p>
          <strong className="text-ink">Shiakhas and villages are our own rough estimates.</strong> CAPMAS doesn't publish these
          freely. We shared each district's 2023 total among its shiakhas using{' '}
          <Source href="https://data.humdata.org/dataset/worldpop-population-counts-2015-2030-egy">WorldPop's 100 m population grid</Source>{' '}
          (CC BY), then rounded. Compared with each shiakha's share in the 2006 census, half are within a factor of 1.4 and one in
          ten is out by more than 2.4. Some of that gap is real growth. Use them to compare areas, not as counts.
        </p>
        <p>
          <strong className="text-ink">The 2006 column</strong> is the{' '}
          <Source href="https://data.humdata.org/dataset/egypt-population-statistics-0">2006 census</Source>, shown only where a
          shiakha had the same name then. Its boundary may have changed since. A dash means there is no safe match.
        </p>
        <p>
          Boundaries come from the{' '}
          <Source href="https://data.humdata.org/dataset/cod-ab-egy">UN's administrative boundaries for Egypt</Source> (OCHA, from
          CAPMAS, April 2025, CC BY-IGO), simplified for the web. The Arabic names are theirs and the English spellings are ours.
          The working port has no estimate, because the grid places people on its quays.
        </p>
      </div>
    </section>
  );
}
