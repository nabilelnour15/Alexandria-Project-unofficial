// Blog text for each news item, keyed by `NewsItem.id`. Only the post page imports
// this file, so the index stays small.
// Each post is written in our own words from its one source article and checked
// against it: no quotes, no statements attributed to officials, no outside facts.

import type { NewsId } from './newsData';

const posts = {
  "prometeon-amreya-tyre-plant-2026-12": [
    "Daily News Egypt reported on 1 December 2026 that Prometeon Tyre Group Egypt plans to invest about $550 million in a new tyre factory in Amreya, Alexandria. The plans were presented to Deputy Prime Minister for Economic Affairs Hussein Eissa.",
    "According to the report, the new plant would add about 1.5 million tyres a year for heavy trucks, construction equipment and agricultural tractors. Prometeon is wholly owned by China National Tire and Rubber Company.",
  ],
  "shallalat-foundations-2026-11": [
    "Ahram Online reported on 24 November 2026 that a mission headed by Calliope Limneos-Papakosta has uncovered massive limestone foundations of a structure at the Shallalat Gardens in Alexandria. A tunnel extends northward beneath the building.",
    "A committee reviewing the find said the architecture raises the possibility of a funerary function. Any link to the royal tomb of Ptolemy IV Philopator would apply only if that is confirmed, and the committee's chair called it a preliminary hypothesis. The article says excavation and research at the site are continuing.",
  ],
  "governor-metro-tram-timelines-2026-11": [
    "Masrawy reported on 16 November 2026 that Alexandria's governor gave an update on two of the city's big transport projects. He said the metro is due to run around the middle of next year, and that redevelopment of the Raml tram should take two years.",
    "The governor also announced a large beach-nourishment project under presidential directives, running from Montazah to Sidi Gaber and possibly on to Shatby, using sand dredged from the seabed. The aims are to protect streets from heavy trucks and restore sandy areas, and the hope is to finish before next summer.",
    "For comparison, Ahram Online reported on 21 October that the transport minister gave April 2027 as the scheduled start of metro service.",
  ],
  "arab-academy-engineering-protocol-2026-11": [
    "Masrawy reported on 10 November 2026 that Governor Ayman Attia and Dr Ismail Abdel Ghaffar, head of the Arab Academy for Science, Technology and Maritime Transport, signed a cooperation protocol.",
    "Under it, the Academy provides consultancy and engineering services for development and service projects in the governorate. The report lists design work, review of bid documents and offers, technical project reports, periodic supervision of implementation, and soil, foundation and laboratory studies.",
  ],
  "dekheila-logistics-hub-mou-2026-10": [
    "Ahram Online reported on 22 October 2026 that the Alexandria Port Authority, Hassan Allam Utilities and Al-Tarek Capital for Real Estate Asset Management signed a memorandum of understanding.",
    "The memorandum is to study the establishment of a regional logistics and re-export hub measuring 273,008 square metres at Dekheila Port. It is a study stage, and the article indicates terms are to be drafted before work begins.",
  ],
  "alexandria-metro-april-2027-2026-10": [
    "Ahram Online reported on 21 October 2026 that the Alexandria metro is scheduled to enter service in April 2027, according to Transport Minister Kamel El-Wazir, who spoke on Tuesday.",
    "The article says work is nearing completion on the first phase of the metro. It does not name the line or route.",
    "Other reporting gives different timing. Masrawy reported on 16 November that the governor expects the metro to run around the middle of next year.",
  ],
  "amreya-dry-port-2026-10": [
    "Ahram Online reported on 14 October 2026 that Transport Minister Kamel Al-Wazir inaugurated the Al-Amriya dry port in Alexandria.",
    "The article puts total investments at EGP 700 million (about $13 million) and the area at 146,000 square metres. It explains that dry ports allow shipping, storage and handling to take place away from port quays.",
  ],
  "antirhodos-pharos-ring-2026-10": [
    "Masrawy reported on 5 October 2026 that a joint mission of the European Institute of Marine Archaeology and the Supreme Council of Antiquities' Underwater Antiquities Department found a bronze seal ring engraved with the ancient Pharos lighthouse of Alexandria.",
    "The find came at the submerged royal island of Antirhodos in the Eastern Harbor. The report says it is the first time the lighthouse image has been found on a seal ring, and that the same season also yielded pottery and glass.",
  ],
  "raml-tram-suspended-2026-04": [
    "Urban Transport Magazine reported on 10 April 2026 that all services on Alexandria's Raml tram were fully discontinued on 1 April 2026. The article says a partial suspension had already begun on 11 February 2026. The line is being rebuilt as a modern light-rail system, and the magazine gives the end of 2027 as the scheduled reopening.",
    "According to the article, the rebuilt route will cover about 13 km, with average speeds rising from around 11 km/h to about 21 km/h and stops roughly 500 m apart. It will use 30 high-capacity Hyundai Rotem vehicles, and more than half of the route will run on viaducts. The magazine notes that the tram opened in 1863, was electrified from 1902 and carried roughly 80,000 passengers a day on a network of about 32 km.",
    "The magazine also takes a critical view. It describes the project as a major intervention in the city's historic urban fabric, and says that raising the line will replace a tree-lined right-of-way with concrete supports.",
  ],
  "raml-tram-replacement-routes-2026-09": [
    "Alexandria has set up five replacement routes to cover the closed Raml tram as the new school year begins, Masrawy reported on 14 September 2026. The services run with minibuses and microbuses.",
    "According to the report, the routes link Raml station with Fasaha Square in Sidi Bishr, Victoria and Bakos, using either the Corniche or Abu Qir Road. A fifth connector line runs between Bakos, Shads and Victoria. Masrawy listed intervals of four to eight minutes between vehicles.",
    "Full-distance fares on lines one to four are EGP 10, or EGP 7 for half the distance. Microbuses on line three charge EGP 9 and EGP 6, and the connector line has a flat EGP 6 fare. Passengers over 70 ride free, and those over 60 pay half. The paper said the governorate coordinated the plan with the traffic authorities.",
  ],
  "abu-qir-metro-progress-2026-06": [
    "Construction of the first phase of the Alexandria metro, the Abu Qir line, has reached 47% completion, Al-Dostor reported on 8 June 2026. The figure was given during a visit to Alexandria by the prime minister, and the phase is scheduled to open in 2027.",
    "The first phase runs 22 kilometres from Abu Qir to Misr station and has 20 stations, six at ground level and 14 elevated. Al-Dostor gave the track as 6.5 km on the surface and 15.5 km elevated. The project converts the existing Abu Qir to Misr railway line into an electric metro.",
    "The article also listed 21 new trains with 189 cars, built by Egypt's National Company for Railway Industries. It gave capacity as rising from 2,850 to 60,000 passengers per hour in each direction, journey time falling from 50 to 25 minutes, and operating speed rising from 25 to 100 km/h. Later phases are planned towards El-Agamy and Borg El Arab Airport.",
  ],
  "high-speed-rail-central-alexandria-2026-05": [
    "Egypt has signed an agreement to study taking high-speed rail deeper into Alexandria, Egypt Independent reported on 2 May 2026. The Ministry of Transport, represented by the National Authority for Tunnels, signed a cooperation agreement with Germany's Siemens Mobility for a feasibility study on extending the network.",
    "The article said the study would look at two options. One is a connection to Misr Station, allowing transfers to conventional trains and the metro. The other is a link to the high-speed line that runs from Abu Qir to Port Said.",
    "For context, the report noted that Alexandria already has four stations planned on the Green Line: Borg El Arab, Amreya, El Stad and Alexandria station near Lake Mariout, with handover scheduled before the end of 2027. It described the first line, from Sokhna through Alexandria and Alamein to Matrouh, as 675 km with 23 stations.",
  ],
  "raml-tram-minister-review-2026-03": [
    "Transport Minister Kamel El Wazir inspected the Raml tram rehabilitation project alongside Alexandria Governor Ayman Attia, according to a press release from contractor Arab Contractors.",
    "The release said the rebuilt line will be 13.2 km long with 24 stations. Of that, 5.7 km will run at ground level, 7.3 km on an elevated section and 276 metres underground. The route runs west from Victoria through stops including San Stefano, Sidi Gaber, Sporting and Ibrahimia, ending at Raml.",
    "The project includes a contract with Hyundai Rotem for 30 tram units, plus spare parts and eight years of maintenance. The contractor gave capacity as rising from about 4,700 to 13,800 passengers per hour in each direction, with journey time falling from 60 to 35 minutes and headways from nine to three minutes.",
    "On the closure, the release set out a trial suspension from 1 to 10 February 2026, a partial suspension from 11 February, and a full suspension from 1 April 2026. It said 206 replacement vehicles were running on three main corridors.",
  ],
  "ad-ports-alexandria-containers-offer-2026-06": [
    "AD Ports Group has raised its offer for Alexandria Container and Cargo Handling, Enterprise reported on 14 June 2026. The revised tender offer is EGP 27.47 per share, up from EGP 22.99, an increase of 19.5%. Enterprise noted that this is about 3.1% below the share's closing price of EGP 28.36 on the previous Thursday.",
    "The offer targets up to 90% of the company, which Enterprise described as the regulatory ceiling, and is meant to bring AD Ports' combined majority to 51.33%.",
    "The terminals have a combined annual capacity of 1.5 million TEUs and handle around 60% of Alexandria's container capacity. State holdings total 42.9%, split between the maritime transport holding company and the Alexandria Port Authority. Enterprise said completion is expected in the second half of 2026.",
  ],
  "borg-el-arab-factories-2026-06": [
    "Prime Minister Mostafa Madbouly opened new factories and inspected investments in the Borg El Arab industrial zone, Daily News Egypt reported on 7 June 2026.",
    "Among those opened was Jade Textile, a ready-made garment plant covering 60,000 sq m. The report put its investment at about EGP 500 million and said it created more than 6,000 jobs, with exports expected at $250 to 500 million a year. The tour also covered an apparel expansion by Shahinler Egypt 2 on 16,600 sq m with 32 production lines and a 512-kilowatt solar station, a Lipton tea plant with annual capacity of 25,000 tonnes, and the El Gharably industrial complex.",
    "The prime minister also inspected the Alstom railway complex, which is still under development. Daily News Egypt said its electrical-systems factory was 52% complete, with completion of the complex due in October 2026.",
  ],
  "ba-rethinking-rebuilding-2026-10": [
    "The Bibliotheca Alexandrina will host an international symposium called Rethinking Rebuilding from 11 to 13 October 2026 at its Conference Center. According to the library, the event is open to the public and is organised by its Alexandria and Mediterranean Research Center, known as Alex Med.",
    "The library says the symposium treats rebuilding as more than construction, looking also at memory, identity, trust, human relationships and public life. Partners include the architecture firm Snøhetta, the Norwegian Embassy in Cairo, the Norwegian Agency for Development Cooperation (Norad) and the Humane Urbanism Foundation. Snøhetta founders Kjetil Thorsen and Craig Dykers are listed as featured speakers.",
    "The programme will include keynote lectures, public discussions, masterclasses led by Snøhetta and artistic presentations. Visitors will also be able to see an art exhibition titled Rebuilding Humanity, a screening of the documentary Still Human and an outdoor exhibition called Bibliotheca Alexandrina: From Vision to Landmark. The library notes that the event coincides with the 90th anniversary of diplomatic relations between Egypt and Norway.",
  ],
  "ba-travellers-seminar-2026-09": [
    "The Bibliotheca Alexandrina held a seminar on Egypt in the writings of Arab, Muslim and Western travellers on Monday 28 September 2026. It took place in the auditorium hall of the library's Antiquities Museum, according to the library's news page.",
    "Three academics gave lectures. Prof. Kamal Anani of Alexandria University spoke about Egypt as seen and described by Ibn Battuta. Prof. Heba Mahmoud Saad, also of Alexandria University, covered how travellers saw Egypt during the Mamluk era. Prof. Doaa Kandil of Capital University presented a reading of travelogues, looking at writings by travellers and Orientalists about Egypt in the modern era.",
    "The library says the talks highlighted how these visitors recorded detailed observations of Egyptian society, its people, customs, traditions and festivities.",
  ],
  "northern-coast-protection-2026-09": [
    "Daily News Egypt reported on 8 September 2026 that Egypt's water ministry has been advancing coastal protection projects along the northern shoreline, including two works in Alexandria.",
    "The first phase covers 2 km between Bir Masoud and Al-Mahrousa and is intended to protect vulnerable areas from sea-level rise and other effects of climate change. The second phase is a 600 m stretch in the Laurent area, aimed at safeguarding the Corniche seawall and road while restoring the sandy beach.",
    "The report also mentions works elsewhere on the coast, including breakwaters at Ras El-Bar in Damietta, a second phase at Al-Abyad beach in Marsa Matrouh, and protective measures at Motobas in Kafr El-Sheikh. It says the ministry oversees 1,200 km of the northern shoreline and that Minister Hani Sewilam is developing a digital coastal licensing application to streamline applications for projects in coastal areas.",
  ],
  "west-mahrousa-shore-protection-2026-06": [
    "Ahram Gate reported that Hani Swailem, the minister of water resources and irrigation, and Alexandria governor Ayman Attia visited coastal protection works in the West Mahrousa area.",
    "According to the report, the project is set to recover 600 m of eroded beach, with a recovered strip 50 m wide. The wider plan aims to restore 2.6 km of beaches affected by erosion, with completion expected by the end of 2027.",
    "The works involve submerged barriers that protect the shore from waves, allowing the beach to renew itself. The report says this should also improve water quality and provide safe bathing areas. It adds that the governorate would provide logistical support to speed up implementation.",
  ],
  "moharram-bek-excavation-2026-05": [
    "The Jerusalem Post reported on archaeological finds from the Moharram Bek (Muharram Bek) neighbourhood of Alexandria, where excavations in May 2026 uncovered material spanning the Ptolemaic to Byzantine periods.",
    "The discoveries include statues of Greek and Roman deities: Bacchus, Asclepius and a headless figure believed to be Minerva. The team also found coins, lamps, pottery vessels and fragments of amphorae. Structural remains include a circular public bath from the late Ptolemaic era and the remains of a Roman villa with mosaic flooring.",
    "The mission was headed by Professor Ibrahim Mustafa, and Mohamed Abdel Badi led Egypt's Antiquities Sector. The report says the finds fill a gap in knowledge of the south-eastern part of the ancient city and show the area stayed within Alexandria's urban limits into the Byzantine era. Initial restoration has begun, and the possibility of displaying items at the Graeco-Roman Museum and continuing excavation is under discussion.",
  ],
  "beach-lifeguard-checks-2026-05": [
    "Al-Dostor reported that a joint committee toured Alexandria's beaches ahead of the 2026 summer season to check lifeguard readiness. The tour covered beaches from Abu Qir in the east to Kilometre 21 in the west, and formed part of the national Beaches Without Drowning initiative.",
    "The committee included representatives of the Egyptian Diving and Rescue Union and the Central Administration of Tourism and Beach Resorts. It looked at the readiness of rescue arrangements at each beach, the number of lifeguards required, and the number and position of watchtowers, warning flags and floating lines.",
    "The report says the work applies the Egyptian Rescue Code, which sets out how lifeguards are chosen and distributed and what observation towers must be like. Beaches in the eastern sector were grouped by how many visitors they receive, while those in the western sector were grouped by area, so that rescue staff could be shared out fairly.",
  ],
  "summer-2026-corniche-beaches": [
    "Ahram Gate reported ahead of summer 2026 that Alexandria has opened 43 beaches to visitors: 19 in the eastern sector and 24 in the western sector. The report also describes a project to widen the Corniche over 5 km, from Al-Montaza to the Al-Mahrousa hotel in the east of the city.",
    "In the first phase, the road was widened from three to five traffic lanes in each direction, which the report says eased congestion in Sidi Bishr, Miami and Al-Mandara. A second phase includes three new tunnels, upgrades to two existing tunnels and 17 new beach gates with modern facilities.",
    "On prices, the report lists one free public beach, Heroes of Challenge in the Al-Gomrok district. General beaches charge EGP 5, service beaches EGP 10, premium beaches EGP 15 to 20 and tourist beaches EGP 25 to 30, covering chairs, umbrellas and facilities. The scheme aims to receive about 9 million visitors over the holiday season.",
  ],
  "alexandria-university-hospitals-2026-05": [
    "The Ministry of Higher Education reported that healthcare projects worth EGP 632 million were inaugurated at Alexandria University hospitals on 10 May 2026. The higher education minister, the Alexandria governor and the university president took part.",
    "The largest share, EGP 520 million, went to the Main Hospital. It covers two linear accelerators for cancer radiotherapy, a gamma camera, 12 intensive care beds, an interventional radiology unit and upgraded neurosurgery operating rooms, along with ICU and recovery beds for neurosurgery. According to the ministry, nearly EGP 200 million of the Main Hospital costs came from civil society contributions.",
    "Other upgrades cost EGP 63 million at El Mowasah Hospital, including a stem cell separation and storage unit; EGP 14 million at El Shatby Obstetrics and Gynaecology Hospital, covering operating and endoscopy rooms and the IVF unit; and EGP 35 million at El Shatby Children's Hospital, including 11 modern incubators for neonatal intensive care.",
  ],
  "iskandariya-btefrah-2026-07": [
    "Al-Bawaba News reported that the fifth edition of the \"Iskandariya Btefrah\" summer initiative is continuing its activities on Alexandria's beaches. The programme is run with the governorate's youth and sports directorate.",
    "According to the report, the sessions have moved between several of the city's beaches. They include fitness exercises, a running marathon, and football, volleyball and racquet matches, along with face painting for children. The report places the initiative within the city's summer 2026 programme.",
  ],
  "green-smart-projects-2026-06": [
    "Al-Ahram Gate reported on 30 June 2026 that Alexandria's governor, Ayman Attia, received Ambassador Hisham Badr, the general coordinator of the National Initiative for Smart Green Projects. The meeting concerned Alexandria's participation in the initiative.",
    "The report describes the initiative's focus areas as new and renewable energy, waste management and water conservation, among others. It also mentions an information seminar scheduled for the following day, 1 July, at 10:00 am in the hall of the Faculty of Engineering.",
  ],
  "encroachment-removals-2026-06": [
    "Al-Dostor reported on 8 June 2026 that Alexandria's districts removed 25 building violations and encroachments as part of the second phase of the 29th national removal wave.",
    "The removals took place in four districts: Montaza First, the Central District, Amreya First and the East District. They covered unauthorised upper floors, corrugated-metal structures, concrete columns, unlicensed warehouses and walls. In the East District alone, the report gives an area of roughly 2,100 square metres.",
    "The report lists the neighbourhoods concerned, including Dureidar Land and Khorshid in Montaza, and Abdul Qader and Al-Harabi in Amreya.",
  ],
  "shop-licence-single-window-2026-06": [
    "Masrawy reported on 2 June 2026 that Alexandria has opened its first unified window for licensing shops and other commercial premises. The window opened in April 2026.",
    "According to the report, it was set up by the governorate together with the Alexandria Chamber of Commerce and is located inside the Chamber's headquarters. The idea is to bring licensing steps that previously involved several offices into a single place.",
    "The article presents the window as one of several service projects across Egypt's governorates.",
  ],
  "urban-capacity-phase-two-2026-04": [
    "Al-Dostor reported on 30 April 2026 on a review of the second phase of an urban capacity-building project in Alexandria. The meeting involved the governorate, the Urban Development Fund and the German development agency GIZ.",
    "The first phase took place in Abu Qir. Phase two covers Karmouz, in the West District, and El-Labban, in the Gomrok District, and runs from 2026 to 2029.",
    "The report lists phase-one results in Abu Qir: the development of two health units, an emergency building at Abu Qir General Hospital, and work on a local school.",
  ],
  "amreya-hospital-expansion-2026-04": [
    "Al-Dostor reported on 29 April 2026 that an expansion of El-Amreya General Hospital in Alexandria has opened. It was carried out in cooperation with the Alexandria Petroleum Company and several other national companies.",
    "The main change is to the surgical wing, where the number of operating rooms rises from three to six. The report also mentions expanded intermediate-care and paediatric-care units, an external corridor added to meet sterilisation standards, and a specialised surgery room.",
    "The article gives projected figures of 432 operations a month and 5,184 a year.",
  ],
  "health-insurance-hospitals-inspection-2026-04": [
    "Al-Watan reported on 5 April 2026 that Alexandria's governor, Ayman Attia, toured two health-insurance hospitals: Gamal Abdel Nasser Hospital and Sporting Students Hospital. The chair of the Health Insurance Authority and the deputy governor accompanied the tour.",
    "The report gives Gamal Abdel Nasser Hospital as having 550 beds, around 2,200 operations and 1,960 dialysis sessions a month. Areas visited there included cardiac care, open-heart surgery, intensive care and the emergency department.",
    "At Sporting Students Hospital, listed with 342 beds and about 1,450 operations a month, the tour included open-heart care, a newly established haemophilia centre and a 30-machine dialysis centre.",
  ],
  "governor-sworn-in-2026-02": [
    "Youm7 reported that Ayman Mohamed Ibrahim Attia took the constitutional oath as governor of Alexandria on 16 February 2026, before President Abdel Fattah El-Sisi.",
    "He was one of 20 governors and 12 deputy governors who took the oath at the same ceremony. The report says Prime Minister Mostafa Madbouly and the Minister of Local Development, Manal Awad, were present.",
  ],
} satisfies Partial<Record<NewsId, readonly string[]>>;

/** Looked up by `NewsItem.id` (a plain string at the call site). */
export const newsPosts: Readonly<Partial<Record<string, readonly string[]>>> = posts;
