import { fold } from '@/lib/text';

/** Anchor id of a sight in the "What to see" list, e.g. "sight-citadel-of-qaitbay". */
export const sightId = (name: string) =>
  `sight-${fold(name).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

/** Link to a sight's entry on the Visit page. WhatToSee opens the right tab for it. */
export const sightPath = (name: string) => `/visit#${sightId(name)}`;
