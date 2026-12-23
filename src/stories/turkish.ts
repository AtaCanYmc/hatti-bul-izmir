import type { TransitMode } from "../transit-schema/index.js";
import type { StoryStop } from "./types.js";

/** Dative (-e), locative (-de) and ablative (-den): the only cases the story templates use. */
export type TurkishCase = "abl" | "dat" | "loc";

const FRONT = "eiöüEİÖÜ";
const VOWELS = "aıouAIOU" + FRONT;
/** Voiceless consonants harden the -d of a suffix: Alsancak'ta, Pasaport'tan. */
const VOICELESS = "fstkçşhpFSTKÇŞHP";

/**
 * A place name with a case suffix after an apostrophe. `possessive` is for names that already end in
 * a possessive (Cumaovası): they take -n- where others take -y- or nothing.
 */
export function withSuffix(name: string, kase: TurkishCase, possessive = false): string {
  const lastVowel = [...name].reverse().find((c) => VOWELS.includes(c));
  const last = name.at(-1);
  if (!lastVowel || !last || !/\p{L}/u.test(last)) throw new Error(`cannot add a Turkish suffix to "${name}"`);
  const v = FRONT.includes(lastVowel) ? "e" : "a";
  if (kase === "dat") return `${name}'${possessive ? "n" : VOWELS.includes(last) ? "y" : ""}${v}`;
  const d = !possessive && VOICELESS.includes(last) ? "t" : "d";
  return `${name}'${possessive ? "n" : ""}${d}${v}${kase === "abl" ? "n" : ""}`;
}

/**
 * Stop names that are also districts or neighbourhoods, so "Bostanlı'da buluşacak" reads as a place.
 * An allow-list on purpose. Every other stop is written as a stop ("Stadyum metro istasyonunda"),
 * because many are named after schools, hospitals and people, and a story must not claim that
 * someone works at one or is visiting another. Left out: names that double as a given name or
 * another city (Hilal, Turan, Selçuk, Hatay, Ataşehir). Value: whether the name ends in a possessive.
 */
export const AREA_NAMES: ReadonlyMap<string, boolean> = new Map([
  ...[
    "Alaybey", "Aliağa", "Alsancak", "Atakent", "Balçova", "Basmane", "Bayraklı", "Bornova", "Bostanlı", "Çiğli",
    "Egekent", "Gaziemir", "Göztepe", "Güzelbahçe", "Güzelyalı", "Halkapınar", "Karabağlar", "Karşıyaka", "Konak",
    "Mavişehir", "Menemen", "Mordoğan", "Pasaport", "Şirinyer", "Torbalı", "Urla", "Üçkuyular", "Üçyol",
  ].map((n): [string, boolean] => [n, false]),
  ["Cumaovası", true],
]);

const STOP_NOUN: Record<TransitMode, { nom: string } & Record<TurkishCase, string>> = {
  bus: { nom: "otobüs durağı", dat: "otobüs durağına", loc: "otobüs durağında", abl: "otobüs durağından" },
  ferry: { nom: "vapur iskelesi", dat: "vapur iskelesine", loc: "vapur iskelesinde", abl: "vapur iskelesinden" },
  metro: { nom: "metro istasyonu", dat: "metro istasyonuna", loc: "metro istasyonunda", abl: "metro istasyonundan" },
  rail: { nom: "İZBAN istasyonu", dat: "İZBAN istasyonuna", loc: "İZBAN istasyonunda", abl: "İZBAN istasyonundan" },
  tram: { nom: "tramvay durağı", dat: "tramvay durağına", loc: "tramvay durağında", abl: "tramvay durağından" },
};

const MODE_NAME: Record<TransitMode, string> = {
  bus: "otobüs",
  ferry: "vapur",
  metro: "metro",
  rail: "İZBAN",
  tram: "tramvay",
};
const MODE_ORDER: readonly TransitMode[] = ["metro", "tram", "rail", "ferry", "bus"];

/** The exact stop: "Konak metro istasyonu". Used wherever the rule depends on which stop it is. */
export function stopPhrase(stop: StoryStop, kase: TurkishCase | "nom" = "nom"): string {
  return `${stop.name} ${STOP_NOUN[stop.mode][kase]}`;
}

/** Tram platforms carry their side in the name: "Güzelyalı (Deniz)". Sentences drop it, rules keep it. */
function spokenName(name: string): string {
  return name.replace(/\s*\((?:Deniz|Kara)\)$/, "");
}

/** The place in a sentence: "Bostanlı'da", or "Stadyum metro istasyonunda" when it is no known area. */
export function placePhrase(stop: StoryStop, kase: TurkishCase): string {
  const name = spokenName(stop.name);
  const possessive = AREA_NAMES.get(name);
  return possessive === undefined ? stopPhrase({ ...stop, name }, kase) : withSuffix(name, kase, possessive);
}

/** "metro, tramvay ve İZBAN", in the game's usual mode order. */
export function modeList(modes: readonly TransitMode[]): string {
  const names = MODE_ORDER.filter((m) => modes.includes(m)).map((m) => MODE_NAME[m]);
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ve ${names.at(-1)!}`;
}

const NUMBERS = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on"];

export function numberWord(n: number): string {
  return NUMBERS[n] ?? String(n);
}

/** "aktarmasız", "tek aktarmayla", "iki aktarmayla". */
export function transferPhrase(count: number): string {
  return count === 0 ? "aktarmasız" : `${count === 1 ? "tek" : numberWord(count)} aktarmayla`;
}
