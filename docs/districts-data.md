# Districts and population data

How the districts map (`/map?view=districts`) was made, where each number comes from, and how far to trust it. The files are written by `scripts/build-districts.mjs`. Don't edit them by hand.

| File | Holds |
|---|---|
| `src/data/districtsData.ts` | 19 districts and 137 shiakhas and villages: names, area, population |
| `public/geo/alexandria-units.json` | Simplified boundaries for the map |

## Sources

| What | Source | Licence | Date |
|---|---|---|---|
| Boundaries and Arabic names | [UN OCHA administrative boundaries for Egypt (COD-AB)](https://data.humdata.org/dataset/cod-ab-egy), from CAPMAS | CC BY-IGO | Valid 17 Apr 2025 |
| District population, 2017 census and mid-2023 estimate | CAPMAS, read from [City Population](https://www.citypopulation.de/en/egypt/admin/02__al_iskandariyah/) | Facts, credited | 28 Mar 2017; 1 Jul 2023 |
| Population grid, 100 m | [WorldPop R2025A](https://data.humdata.org/dataset/worldpop-population-counts-2015-2030-egy) | CC BY | 2023 layer |
| 2006 census by shiakha | [Egypt population statistics on HDX](https://data.humdata.org/dataset/egypt-population-statistics-0) | Legacy HDX terms | 2006 |

## What is official and what is ours

- **Districts (2017 and 2023) are CAPMAS figures.** Both columns add up exactly to the governorate totals: 5,163,750 and 5,546,663.
- **Shiakhas and villages in 2023 are this site's rough estimates.** CAPMAS doesn't publish them freely. Always label them as rough estimates.
- **The 2006 column is a census count**, shown for the 83 units whose name matched safely. Boundaries may have changed since.
- **English spellings are ours.** All 137 were checked against the Arabic.

## Method for the 2023 estimates

1. Add up the WorldPop grid inside each shiakha or village.
2. Work out each one's share of its district.
3. Share out the district's CAPMAS mid-2023 figure in the same proportions, then round.

The working port (`012-011`) has no estimate. The grid put about 24,000 people on its quays, so those people are shared among the rest of El-Gomrok.

## Accuracy

Compared with each unit's share in the 2006 census (58 units that could be compared):

- Half are within a factor of 1.41.
- 75% are within 1.77.
- 90% are within 2.36.

Some of that gap is real growth between 2006 and 2023. The estimates are good for comparing areas and not good as counts.

## Known doubts

- **Borg El Arab:** the mid-2023 figure is 134,265, but another CAPMAS list for January 2023 gives 92,175. The district's panel says so.
- **Boundaries** are simplified for the web, so they can be some metres off. They are not legal boundaries.

## Rebuilding it

The downloads are too large to keep here. The script needs a folder with two files cut from them:

- `alx_admin3.geojson`: the Alexandria units from the OCHA boundaries.
- `zonal.json`: the grid total per unit, and the matched 2006 counts.

```bash
node scripts/build-districts.mjs <that folder>
```

When CAPMAS publishes new district figures, change the `DISTRICTS` table in the script, run it again, and update `districtPopulation` in `src/data/facts.ts`.
