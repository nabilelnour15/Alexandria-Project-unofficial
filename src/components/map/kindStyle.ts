import { BedDouble, Church, Landmark, Palette, ShoppingBag, TrainFront, UtensilsCrossed, Waves, type LucideIcon } from 'lucide-react';
import type { PlaceKind } from '@/data/placesData';

/** Icon and marker colour for each kind of place. The icon carries the meaning; colour only groups. */
export const kindStyle: Record<PlaceKind, { icon: LucideIcon; marker: string }> = {
  sight: { icon: Landmark, marker: 'bg-sea text-white' },
  museum: { icon: Palette, marker: 'bg-sea text-white' },
  faith: { icon: Church, marker: 'bg-sea text-white' },
  sea: { icon: Waves, marker: 'bg-seaglass text-ink' },
  food: { icon: UtensilsCrossed, marker: 'bg-terracotta text-white' },
  market: { icon: ShoppingBag, marker: 'bg-terracotta text-white' },
  stay: { icon: BedDouble, marker: 'bg-ink-soft text-white' },
  transport: { icon: TrainFront, marker: 'bg-ink-soft text-white' },
};
