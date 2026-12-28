# Image credits

Real photos used on the site, with their source and licence. Add a row whenever a real photo is added or replaced. CC BY and CC BY-SA images must also show the credit on the page where they appear. AI images aren't listed here; they carry the `ConceptBadge` instead (see `docs/image-prompts.md`).

| File | What it shows | Author | Licence | Source | Added |
|---|---|---|---|---|---|
| `public/images/og-image.jpg` | Citadel of Qaitbay at night (share preview, cropped to 1200×630) | Aimty17 | CC0 1.0 (public domain, no attribution required) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Qaitbay_citadel_in_Alexandria_02.jpg) | 2026-10 |
| `public/images/news/raml-tram.jpg` | Alexandria tramway trams at Raml Station (Mahattat El Raml) (news blog and projects page) | Bilal Detailz | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:TRAM_at_RAML_STATION.jpg) | 2026-10 |
| `public/images/news/rail.jpg` | General view of the Mahatat Misr area, with Alexandria Railway Station (news blog and invest page) | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mahatat_Misr,_Alexandria.jpg) | 2026-10 |
| `public/images/news/port.jpg` | The Port of Alexandria harbour (news blog) | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Alexandria_Port.jpg) | 2026-10 |
| `public/images/news/industry.jpg` | Farag Allah factory, New Borg El Arab City (news blog) | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Farag_Allah_factory_2.jpg) | 2026-10 |
| `public/images/news/library.jpg` | Bibliotheca Alexandrina, Alexandria (news blog) | Vyacheslav Argenberg | CC BY 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Egypt,_Alexandria,_Bibliotheca_Alexandrina.jpg) | 2026-10 |
| `public/images/news/corniche.jpg` | Alexandria Corniche seafront, showing the Cotton Palace and Cecil Hotel (news blog and home page) | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Corniche_of_Alexandria.jpg) | 2026-10 |
| `public/images/news/beach.jpg` | Stanley Beach, Alexandria, from Stanley Bridge (news blog and Live here page) | Leonard J. DeFrancisci | CC BY-SA 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Stanley_Beach_in_Alexandria.jpg) | 2026-10 |
| `public/images/news/archaeology.jpg` | Kom el-Dikka area, Alexandria, with the Roman Theatre (news blog) | Abdelrhman 1990 | CC BY 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kom_el-Dikka,_Alexandria.jpg) | 2026-10 |
| `public/images/news/hospital.jpg` | Entrance to the Faculty of Medicine, Alexandria University (news blog) | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Faculty_of_Medicine,_Alexandria_University.jpg) | 2026-10 |
| `public/images/news/city.jpg` | Saad Zaghloul Square at Raml Station, Alexandria (news blog) | Maher27777 | Public domain | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Saad_Zaghloul_sqaure_Alexandria.jpg) | 2026-10 |
| `public/images/electric-bus-alexandria.jpg` | Electric bus, Alexandria Passenger Transportation Authority (Aug 2023) | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Alexandria_Electric_bus.jpg) | 2026-10 |
| `public/images/egypt-farmland-green.jpg` | Green farmland with palms in rural Egypt (exact location not stated on Commons; not confirmed Delta/Alexandria) | Amr F.Nagy | CC0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Egyptian_countryside_full_green.jpg) | 2026-10 |
| `public/images/alexandria-port-cranes.jpg` | General view of Alexandria port | Abdelrhman 1990 | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Alexandria_Port.jpg) | 2026-10 |
| `public/images/stanley-bridge-alexandria-2019.jpg` | Stanley Bridge, El-Gaish Road, Alexandria (Jan 2019) | Шухрат Саъдиев (Shukhrat Sadiev) | CC BY-SA 4.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Stanley_Bridge,_Alexandria,_Jan._2019-1.jpg) | 2026-10 |
| `public/images/white-sand-mediterranean-coast.jpg` | White-sand beach, Marsa Matrouh on Egypt's Mediterranean coast (not Alexandria itself; a few distant bathers, not identifiable) | Fayza | CC BY-SA 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Marsa_Matrouh_city_in_Egypt_on_the_northern_coast_of_the_Mediterranean_10.JPG) | 2026-10 |
| `public/images/salt-works-lake-mariout.jpg` | Dried section of Lake Mariout, Alexandria, used for salt refining | TheEgyptian (English Wikipedia) | CC BY-SA 3.0 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Salt_refining-Lake_Mariout.JPG) | 2026-10 |
| `public/images/great-library-corven-engraving.jpg` | O. von Corven's 19th-century artistic rendering of the Library of Alexandria (imagined, based on some archaeological evidence) | O. Von Corven (19th century) | Public domain | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ancientlibraryalex.jpg) | 2026-10 |

## Marker photos on the map

`public/images/places/*.webp` are small crops of the 17 landmark photos the site has used since February 2026 (`image` in `src/data/visitData.ts`), made by `scripts/build-map-thumbs.mjs`. **The author and licence of those 17 photos were never recorded**, so neither the photos nor these crops can be credited yet. See `docs/TODO.md`.

## Materials on the 3D landmarks

Scanned surfaces from [Poly Haven](https://polyhaven.com), all CC0 1.0 (no attribution required), added 2026-12. `scripts/build-landmark-textures.py` shrinks and recolours them. The granite, dome carving, Library wall, flats and sea in the same folder are drawn by that script.

| Files in `public/textures/landmarks/` | Source |
|---|---|
| `limestone-*.webp` | [sandstone_blocks_05](https://polyhaven.com/a/sandstone_blocks_05) |
| `ashlar-*.webp` | [sandstone_blocks_08](https://polyhaven.com/a/sandstone_blocks_08) |
| `rock-*.webp` | [rock_face_03](https://polyhaven.com/a/rock_face_03) |
| `plaster-*.webp` | [concrete_wall_003](https://polyhaven.com/a/concrete_wall_003) |
| `brick-*.webp` | [castle_brick_02_red](https://polyhaven.com/a/castle_brick_02_red) |
| `tiles-*.webp` | [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) |
| `gravel-*.webp` | [stadium_limestone_gravel_floor](https://polyhaven.com/a/stadium_limestone_gravel_floor) |
| `asphalt-*.webp` | [asphalt_02](https://polyhaven.com/a/asphalt_02) |
