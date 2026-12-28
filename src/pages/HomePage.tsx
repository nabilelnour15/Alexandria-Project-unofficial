import Hero from '../sections/Hero';
import ProjectsHero from '../sections/ProjectsHero';
import About from '../sections/About';
import VisitTeaser from '../sections/visit/VisitTeaser';
import GovernorSection from '../sections/GovernorSection';
import Invest from '../sections/Invest';
import Services from '../sections/Services';
import NewsTeaser from '../sections/NewsTeaser';
import CTA from '../sections/CTA';
import PageMeta from '../components/PageMeta';

export default function HomePage() {
    return (
        <div className="bg-white">
            <PageMeta path="/" />
            {/* What readers come for first, then the city, then projects and government.
                Backgrounds: photo and ink, wash, white, photo and wash, white, ink, wash, white, papyrus. */}
            <Hero />
            <VisitTeaser />
            <NewsTeaser />
            <About isTeaser />
            <Services isTeaser />
            <Invest />
            <ProjectsHero />
            <GovernorSection />
            <CTA />
        </div>
    );
}
