import VisitHero from './visit/VisitHero';
import WhenToGo from './visit/WhenToGo';
import GettingAround from './visit/GettingAround';
import WhatToSee from './visit/WhatToSee';
import ThingsToDo from './visit/ThingsToDo';
import EatAndStay from './visit/EatAndStay';
import VisitHelp from './visit/VisitHelp';
import TripPlanner from './visit/planner/TripPlanner';

export default function Visit() {
  return (
    <>
      <VisitHero />
      <TripPlanner />
      <WhenToGo />
      <GettingAround />
      <WhatToSee />
      <ThingsToDo />
      <EatAndStay />
      <VisitHelp />
    </>
  );
}
