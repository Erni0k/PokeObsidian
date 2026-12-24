/**
 * Rarities as TCGdex spells them, one group per line: the English name first,
 * then the names the API uses in other languages. Listed names match in any
 * word order, case and punctuation ("Rare Holo" = "Holo Rare"); a name that
 * isn't listed forms its own group.
 */
const RARITY_GROUPS: [name: string, ...aliases: string[]][] = [
	["Common", "Commune", "Häufig", "Común", "Comune", "Comum"],
	["Uncommon", "Peu Commune", "Ungewöhnlich", "Non comune", "Incomum"],
	["Rare", "Selten", "Rara"],
	["Holo Rare", "Holografisch Selten", "Holo Rara", "Olografica Rara"],
	["Holo Rare V", "Holografisch Selten V", "Holo Rara V", "Olografica Rara V"],
	["Holo Rare VMAX", "Holografisch Selten VMAX", "Holo Rara VMAX", "Olografica Rara VMAX"],
	["Holo Rare VSTAR", "Holografisch Selten VSTAR", "Holo Rara VSTAR", "Olografica Rara VSTAR"],
	["Holo Rare LV.X", "Holografisch Selten LV.X", "Holo Rara LV.X", "Olografica Rara LV.X"],
	["Double Rare", "Doppelselten", "Rara Doble", "Rara doppia", "Rara Dupla"],
	["Ultra Rare", "Ultra Selten", "Ultra Rara", "Ultrarara"],
	["Hyper Rare", "Hyperselten", "Rara Híper", "Rara iper", "Hiper rara"],
	["Mega Hyper Rare", "Mega Hyper Selten", "Mega Hiper Rara", "Mega Iper Raro", "Mega Hiper Raro"],
	["Secret Rare", "Magnifique rare", "Versteckt Selten", "Rara Secreta", "Segreto rara", "Rare Secreta"],
	["Illustration Rare", "Selten, Illustration", "Rara Ilustración", "Rara illustrazione", "Ilustração Rara"],
	["Special Illustration Rare", "Illustration spéciale rare", "Selten, besondere Illustration", "Rara Ilustración Especial", "Rara illustrazione speciale", "Ilustração Rara Especial"],
	["Shiny Rare", "Shiny rara"],
	["Shiny Rare V", "Shiny rara V"],
	["Shiny Rare VMAX", "Shiny rara VMAX"],
	["Shiny Ultra Rare", "Chromatique ultra rare", "ultraselten, Schillernd", "Rara Ultra Variocolor", "ultrarara cromatica", "Brilhante Ultra Rara"],
	["ACE SPEC Rare", "HIGH-TECH rare", "ASS-KLASSE", "Rara AS TÁCTICO", "rara ASSO TATTICO", "ACE SPEC Raro"],
	["Amazing Rare", "Magnifique", "Atemberaubend", "Increíbles", "Policrome", "Raras Incríveis"],
	["Radiant Rare", "Radieux Rare", "Selten, Strahlend", "Rara Radiante", "Rara Lucente"],
	["Black White Rare", "Rare Noir Blanc", "Schwarz-Weiß Selten", "Rara Blanca y Negra", "Rara Bianco e Nero", "Rara Preto e Branco"],
	["Rare PRIME", "selten, Primus", "Rara Primigenia", "Super rara", "Rara Prime"],
	["LEGEND", "LÉGENDE", "LEYENDA", "LEGGENDA"],
	["Classic Collection", "Collection Classique", "Klassische Kollektion", "Colección Clásica", "Collezione Classica", "Coleção Clásica"],
	["Full Art Trainer", "Dresseur Full Art", "Vollkunsttrainer", "Entrenador de arte completo", "Allenatore d'arte completa", "Arte Completa de Treinador"],
];

/** How TCGdex says "this card has no rarity" (e.g. basic energies). */
const NO_RARITY = ["None", "Sans Rareté", "Keine", "Ninguno", "Nessuna"];

/** The words of a rarity, without case, accents and order. */
function rarityKey(name: string): string {
	return name
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
		.sort()
		.join(" ");
}

const GROUP_BY_KEY = new Map<string, string>();
for (const names of RARITY_GROUPS) {
	for (const name of names) GROUP_BY_KEY.set(rarityKey(name), names[0]);
}
const NO_RARITY_KEYS = new Set(["", ...NO_RARITY.map(rarityKey)]);

/**
 * One name for all spellings of a rarity ("Rare Holo", "Holo Rare" and
 * "Holografisch Selten" → "Holo Rare"), or undefined when there is none.
 */
export function rarityGroup(rarity: string | undefined): string | undefined {
	const name = rarity?.trim() ?? "";
	const key = rarityKey(name);
	if (NO_RARITY_KEYS.has(key)) return undefined;
	return GROUP_BY_KEY.get(key) ?? name.replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase());
}
