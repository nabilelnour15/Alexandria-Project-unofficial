import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { leaveLink, saveTrip, tripFromParams, useLeftLink, useSavedTrip, type Trip } from './tripStore';

const PLAN_KEYS = ['start', 'pace', 'base', 'likes', 'plan'];

/**
 * The plan on screen: the one in the link if there is one, otherwise the visitor's own.
 * Saving a change to a shared plan makes it the visitor's own and leaves the link.
 */
export function useTrip() {
  const [params, setParams] = useSearchParams();
  const saved = useSavedTrip();
  const left = useLeftLink();
  const shared = useMemo(() => (params.toString() === left ? null : tripFromParams(params)), [params, left]);

  const closeShared = useCallback(() => {
    leaveLink(params.toString());
    setParams(
      (now) => {
        const rest = new URLSearchParams(now);
        PLAN_KEYS.forEach((k) => rest.delete(k));
        return rest;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [params, setParams]);

  const save = (next: Trip | null) => {
    saveTrip(next);
    if (shared) closeShared();
  };

  return { trip: shared ?? saved, saved, shared, params, setParams, save, closeShared };
}
