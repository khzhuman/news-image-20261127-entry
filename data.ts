// Data for the Friday 27 November 2026 edition.
// Every fact below is traced to local-grade/newsimage/research-27nov.md.
// Certainty: CONFIRMED = official or multi-source confirmation;
// REPORTED = single credible report / attributed; CLAIM = attributed but unverified.

export type Certainty = "CONFIRMED" | "REPORTED" | "CLAIM";

export interface Pictured {
  n: number;
  region: string;
  topic: string;
  headline: string;
  summary: string;
  certainty: Certainty;
  source: string;
  lat: number;
  lon: number;
  scene: string;
  lead: boolean;
}

export interface Brief {
  n: number;
  region: string;
  place: string;
  text: string;
  certainty: Certainty;
  source: string;
}

export const EDITION_DATE = "Friday 27 November 2026";

export const PICTURED: Pictured[] = [
  { n: 1, region: "Mideast", topic: "WAR", headline: "US disables second ship breaching Iran blockade",
    summary: "CENTCOM says an aircraft hit the Pacific Archer’s stern; crew unharmed.",
    certainty: "CONFIRMED", source: "CENTCOM", lat: 25.0, lon: 58.0, scene: "ship", lead: true },
  { n: 2, region: "Europe", topic: "POLITICS", headline: "EU leaders fail to agree budget and Ukraine loan",
    summary: "Brussels summit ends a day early; 24 of 27 back a \u20AC45bn loan.",
    certainty: "CONFIRMED", source: "EU Council", lat: 50.85, lon: 4.35, scene: "summit", lead: true },
  { n: 3, region: "Americas", topic: "WEATHER", headline: "Thanksgiving storms leave 100,000s in the dark",
    summary: "Power still out across the US East Coast; Macy\u2019s parade moves to Saturday.",
    certainty: "CONFIRMED", source: "AP", lat: 40.27, lon: -76.88, scene: "storm", lead: true },
  { n: 4, region: "Europe", topic: "UKRAINE WAR", headline: "Zelenskyy: calling Putin a \u2018friend\u2019 is strange",
    summary: "Kyiv offers a Black Sea ceasefire for grain exports.",
    certainty: "CONFIRMED", source: "BBC", lat: 50.45, lon: 30.52, scene: "interview", lead: false },
  { n: 5, region: "Mideast", topic: "WAR", headline: "Israeli strikes kill 4 in Gaza",
    summary: "Hamas: bid to kill al-Hayya failed; two MSF staff died.",
    certainty: "REPORTED", source: "Al Jazeera", lat: 31.5, lon: 34.47, scene: "gaza", lead: false },
  { n: 6, region: "Mideast", topic: "WAR", headline: "Kuwait blames Iran for deadly drone strike",
    summary: "Tehran denies blame for strike on air-defence site.",
    certainty: "REPORTED", source: "Euronews", lat: 29.38, lon: 47.98, scene: "kuwait", lead: false },
  { n: 7, region: "Oceania", topic: "POLITICS", headline: "NZ coalition falls one seat short of a majority",
    summary: "Final count: 65 of 130; a small party decides.",
    certainty: "CONFIRMED", source: "Electoral Commission", lat: -41.29, lon: 174.78, scene: "nz", lead: false },
  { n: 8, region: "Africa", topic: "JUSTICE", headline: "Kenyan cult leader convicted over 123 more deaths",
    summary: "Mackenzie guilty of manslaughter; already serves 200 years.",
    certainty: "CONFIRMED", source: "BBC", lat: -3.22, lon: 40.12, scene: "court", lead: false },
  { n: 9, region: "Americas", topic: "MARKETS", headline: "Wall Street ends its best week in over a year",
    summary: "S&P 500 rises 1.6% in a half-day session as AI shares rebound.",
    certainty: "CONFIRMED", source: "AP", lat: 40.71, lon: -74.01, scene: "market", lead: false },
  { n: 10, region: "Asia", topic: "MARKETS", headline: "Shanghai posts its biggest gain in two years",
    summary: "Index jumps 3.74% as profits grow; Hang Seng up 3.32%.",
    certainty: "CONFIRMED", source: "CNBC", lat: 31.23, lon: 121.47, scene: "shanghai", lead: false },
  { n: 11, region: "Americas", topic: "SPACE", headline: "FCC approves SpaceX plan for a million satellites",
    summary: "Satellite network gets go-ahead; astronomers warn.",
    certainty: "REPORTED", source: "Al Jazeera", lat: 38.9, lon: -77.04, scene: "space", lead: false },
  { n: 12, region: "Europe", topic: "POLITICS", headline: "Germany approves record defence rise",
    summary: "Budget passes; Rheinmetall tempers its outlook.",
    certainty: "CONFIRMED", source: "CNBC", lat: 52.52, lon: 13.4, scene: "berlin", lead: false },
  { n: 13, region: "Africa", topic: "HEALTH", headline: "Uganda tests Moderna Ebola vaccine as outbreak grows",
    summary: "Ebola vaccine trial begins as Congo cases pass 12,000.",
    certainty: "REPORTED", source: "Asharq Al-Awsat", lat: 0.35, lon: 32.58, scene: "ebola", lead: false },
  { n: 14, region: "Asia", topic: "SPORT", headline: "Malinin sets short-program world record in Tokyo",
    summary: "He scores 114.81, beating Nathan Chen\u2019s 113.97.",
    certainty: "CONFIRMED", source: "AFP", lat: 35.68, lon: 139.69, scene: "skating", lead: false },
  { n: 15, region: "Europe", topic: "SPORT", headline: "Forest beat Chelsea 3\u20132 as Gibbs-White scores twice",
    summary: "Forest beat Chelsea at home for first time since 1997.",
    certainty: "CONFIRMED", source: "BBC Sport", lat: 52.95, lon: -1.16, scene: "football", lead: false },
];

export const BRIEFS: Brief[] = [
  { n: 16, region: "Europe", place: "KYIV", text: "Russian drones hit energy and rail sites; Kyiv halts all power exports.", certainty: "REPORTED", source: "Euronews" },
  { n: 17, region: "Europe", place: "RUSSIA", text: "Ukraine strikes Savasleyka air base, damaging five military jets.", certainty: "REPORTED", source: "AP" },
  { n: 18, region: "Europe", place: "KYIV", text: "Russian ballistic missiles hit Kyiv overnight, wounding seven.", certainty: "REPORTED", source: "AP" },
  { n: 19, region: "Europe", place: "FRANKFURT", text: "Spain\u2019s Hern\u00E1ndez de Cos chosen as next ECB president.", certainty: "CONFIRMED", source: "CNBC" },
  { n: 20, region: "Europe", place: "TALLINN", text: "Estonia to close all five road crossings with Russia on 1 Dec.", certainty: "CONFIRMED", source: "Euronews" },
  { n: 21, region: "Europe", place: "BERLIN", text: "US criticises Ukraine deep strikes; German minister hits back.", certainty: "REPORTED", source: "One Turn" },
  { n: 22, region: "Europe", place: "MOSCOW", text: "Russia denies reports of a nuclear-armed satellite plan.", certainty: "CLAIM", source: "Guardian" },
  { n: 23, region: "Europe", place: "CANARIES", text: "Eight migrants found dead on a boat carrying 100 people.", certainty: "REPORTED", source: "Al Jazeera" },
  { n: 24, region: "Europe", place: "MOSCOW", text: "US-led group agrees to buy Lukoil\u2019s overseas assets.", certainty: "REPORTED", source: "AP" },
  { n: 25, region: "Europe", place: "LONDON", text: "UK net migration falls to 77,000, lowest since 1997.", certainty: "CONFIRMED", source: "SCMP" },
  { n: 26, region: "Europe", place: "SPACE", text: "Hera finds stadium-sized crater on asteroid hit by NASA probe.", certainty: "REPORTED", source: "Phys.org" },
  { n: 27, region: "Americas", place: "OTTAWA", text: "Top court largely upholds Quebec religious-symbols ban.", certainty: "CONFIRMED", source: "BBC" },
  { n: 28, region: "Americas", place: "WASHINGTON", text: "US plan for new tariffs draws pushback; Japan rates may hit 15%.", certainty: "REPORTED", source: "Japan Times" },
  { n: 29, region: "Americas", place: "BUENOS AIRES", text: "Congress bars central bank from financing the government.", certainty: "CONFIRMED", source: "Al Jazeera" },
  { n: 30, region: "Americas", place: "BUENOS AIRES", text: "Senate bans online betting by minors, unanimously.", certainty: "CONFIRMED", source: "BBC" },
  { n: 31, region: "Americas", place: "MEXICO CITY", text: "Mexico files complaint over DEA tip line on cartels.", certainty: "CONFIRMED", source: "Al Jazeera" },
  { n: 32, region: "Americas", place: "CARACAS", text: "Venezuela to repeal law barring opposition figures.", certainty: "REPORTED", source: "Al Jazeera" },
  { n: 33, region: "Asia", place: "PYONGYANG", text: "Kim calls for a bigger nuclear arsenal; flag change enshrines it.", certainty: "REPORTED", source: "NPR" },
  { n: 34, region: "Asia", place: "PYONGYANG", text: "Kim reportedly pauses missile aid to Russia after a row.", certainty: "CLAIM", source: "Euronews" },
  { n: 35, region: "Asia", place: "ISLAMABAD", text: "Mecca pact states condemn Houthi attacks on Saudi Arabia.", certainty: "CONFIRMED", source: "Al Jazeera" },
  { n: 36, region: "Asia", place: "DHAKA", text: "Garment workers clash with police over wage; $254m orders move.", certainty: "REPORTED", source: "Reuters" },
  { n: 37, region: "Asia", place: "TOKYO", text: "Core inflation 2.9% supports December BOJ rate hike.", certainty: "CONFIRMED", source: "Japan Times" },
  { n: 38, region: "Asia", place: "SEOUL", text: "South Korea raises key interest rate to 3.25%.", certainty: "CONFIRMED", source: "Yonhap" },
  { n: 39, region: "Asia", place: "HANOI", text: "Vietnam votes to end death penalty for six crimes.", certainty: "CONFIRMED", source: "BBC" },
  { n: 40, region: "Mideast", place: "BEIRUT", text: "Proposal underway for UN peacekeepers to stay past year-end.", certainty: "REPORTED", source: "AP" },
  { n: 41, region: "Mideast", place: "BAGHDAD", text: "Iraq moves to take over Kurdish oil exports and borders.", certainty: "REPORTED", source: "Al Jazeera" },
  { n: 42, region: "Mideast", place: "OIL", text: "Brent nears $98 as Gulf attacks lift oil; gold rebounds past $3,600.", certainty: "REPORTED", source: "Reuters" },
  { n: 43, region: "Mideast", place: "LONDON", text: "UK sanctions eight Israeli settlement firms over West Bank.", certainty: "REPORTED", source: "One Turn" },
  { n: 44, region: "Mideast", place: "TAIZ", text: "Houthi media: Saudi strike kills 11 civilians in Yemen.", certainty: "REPORTED", source: "Al Jazeera" },
  { n: 45, region: "Africa", place: "SUDAN", text: "UN warns hunger will worsen in 16 countries; famine risk in Sudan.", certainty: "CONFIRMED", source: "UN" },
  { n: 46, region: "Africa", place: "LAGOS", text: "Coastal cities sinking faster than thought, study finds.", certainty: "REPORTED", source: "BBC" },
  { n: 47, region: "Africa", place: "ALEXANDRIA", text: "Lighthouse survived 18 quakes over 2,000 years, study finds.", certainty: "REPORTED", source: "Al Jazeera" },
  { n: 48, region: "Oceania", place: "CANBERRA", text: "Australia clears 20% gas reservation for LNG exporters.", certainty: "CONFIRMED", source: "Japan Times" },
];

// UTC timeline — exact verified times only (no "~").
export const UTC_STRIP: { time: string; text: string }[] = [
  { time: "01:00", text: "NZ final count: coalition 65 of 130, one short" },
  { time: "06:00", text: "Nikkei closes +2.11% at 58,711" },
  { time: "07:00", text: "Shanghai closes +3.74%" },
  { time: "18:00", text: "Wall Street closes: S&P +1.6%, best week in over a year" },
  { time: "20:00", text: "Black Friday NFL kicks off in Pittsburgh" },
];

// Big stories deliberately left out, with their REAL dates.
export const DATE_CHECK: { headline: string; date: string; reason: string }[] = [
  { headline: "NFL Thanksgiving triple-thriller, all 3 games decided in final seconds", date: "2026-11-26", reason: "played Thu 26 Nov, not the depicted day" },
  { headline: "Congo Ebola passes 12,000 cases, 5,904 dead", date: "2026-11-26", reason: "ministry data reported Thu 26 Nov" },
  { headline: "Bangkok oil facility explosion injures 9", date: "2026-11-26", reason: "explosion Thu 26 Nov" },
  { headline: "Lula picks banker Trabuco as finance minister", date: "2026-11-26", reason: "announced Thu 26 Nov" },
  { headline: "FIFA victim of criminal cyberattack", date: "2026-11-26", reason: "reported Thu 26 Nov" },
  { headline: "Cairo tanker fire kills 31", date: "2026-11-25", reason: "crash Wed 25 Nov; driver detained Fri" },
  { headline: "Trump would welcome Putin at G20 in Florida", date: "2026-11-26", reason: "said Thu 26 Nov" },
  { headline: "Earth exceeds 2C warming for seven straight days, a first", date: "2026-11-27", reason: "left out for space; science brief" },
];

export const NOT_YET = "Not yet: Spain votes Sun 29 Nov \u00B7 Taiwan votes Sat 28 Nov \u00B7 OPEC+ meets Sun 29 Nov";

export const SOURCES_LINE = "Sources: Reuters \u00B7 AP \u00B7 BBC \u00B7 Al Jazeera \u00B7 AFP \u00B7 CNBC \u00B7 UPI \u00B7 France 24 \u00B7 Guardian \u00B7 NPR \u00B7 UN News";

export const REGION_COLORS: Record<string, [number, number, number]> = {
  Americas: [46, 125, 50],
  Europe: [21, 101, 192],
  Mideast: [198, 40, 40],
  Asia: [245, 124, 0],
  Africa: [123, 31, 162],
  Oceania: [0, 121, 107],
  Global: [84, 110, 122],
};
