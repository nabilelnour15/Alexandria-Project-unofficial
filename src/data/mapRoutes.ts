// Guided routes on /map. Every stop is a place from placesData.ts that can go into a trip plan.

export interface MapRoute {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  /** Ids from placesData.ts, in order. */
  readonly stops: readonly string[];
}

export const mapRoutes: readonly MapRoute[] = [
  {
    id: 'ancient', name: 'Ancient Alexandria',
    text: 'Tombs, a temple column, a theatre and a museum, ending at the fort where the lighthouse stood.',
    stops: ['catacombs', 'pillar', 'theatre', 'graeco-roman', 'qaitbay'],
  },
  {
    id: 'corniche', name: 'Along the Corniche',
    text: 'The seafront from the fort in the west to the palace gardens in the east.',
    stops: ['qaitbay', 'mursi', 'library', 'stanley-bridge', 'montaza'],
  },
  {
    id: 'downtown', name: 'Downtown on foot',
    text: 'Market lanes, the square by the sea, a cathedral and the home of the poet Cavafy.',
    stops: ['french-market', 'saad-zaghloul', 'st-mark', 'cavafy', 'graeco-roman'],
  },
];
