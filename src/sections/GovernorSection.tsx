import { Link } from 'react-router-dom';
import { governorData } from '../data/governorData';

/** Home-page teaser for the /governor page: one compact row. */
export default function GovernorSection() {
  return (
    <section aria-labelledby="governor-teaser-title" className="bg-white py-12 md:py-16">
      <div className="alex-container flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-display text-xl text-sea">{governorData.title}</p>
          <h2 id="governor-teaser-title" className="mt-1 text-3xl text-ink md:text-4xl">
            {governorData.honorific}&nbsp;{governorData.name}
          </h2>
          <p className="mt-3 text-pretty text-ink-soft">
            {governorData.tenure}. {governorData.background}.
          </p>
        </div>
        <Link to="/governor" className="alex-btn-secondary shrink-0">
          Read the full biography
        </Link>
      </div>
    </section>
  );
}
