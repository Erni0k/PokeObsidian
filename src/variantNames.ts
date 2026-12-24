import type { TcgdexVariantDetailed } from "./types";

/**
 * TCGdex translates the names of a card's variants (DE "Normal"/"Standard",
 * ES "básico"/"estándar"). English name → its other spellings, from TCGdex's
 * own translations; every spelling has a single English name.
 */
const TRANSLATIONS: Record<string, string[]> = {
	// Types
	normal: ["básico", "normale"],
	holo: ["olografica"],
	reverse: ["reversa"],
	metal: ["metall", "métal", "metallo"],
	// Sizes
	standard: ["estándar", "padrão"],
	// Subtypes
	shadowless: ["schattenlos", "sin sombra", "sans ombre", "senza ombra", "sem sombra"],
	unlimited: ["unbegrenzt", "ilimitado", "illimité", "illimitato"],
	"1999-2000-copyright": ["copyright 1999-2000"],
	"missing-expansion-symbol": ["fehlendes erweiterungssymbol", "símbolo de expansión faltante", "symbole d’extension manquant", "simbolo di espansione mancante", "símbolo de expansão ausente"],
	"gold-border": ["goldener rand", "borde dorado", "bord doré", "bordo dorato", "borda dourada"],
	"missing-hp": ["fehlende kp", "faltan ps", "pv manquants", "ps mancanti", "ps ausentes"],
	"aoki-error": ["aoki-fehler", "error de aoki", "erreur aoki", "errore aoki", "erro aoki"],
	"1999-copyright": ["copyright 1999"],
	"evolution-box-error": ["evolutionskasten-fehler", "error en la caja de evolución", "erreur boîte d’évolution", "errore riquadro evoluzione", "erro na caixa de evolução"],
	"no-holo-error": ["kein holo-fehler", "error sin holo", "erreur sans holo", "errore senza holo", "erro sem holo"],
	"d-ink-dot-error": ["d-tintenpunkt-fehler", "error de punto de tinta d", "erreur point d’encre d", "errore punto d'inchiostro d", "erro de ponto de tinta d"],
	"energy-symbol-error": ["energiesymbol-fehler", "error de símbolo de energía", "erreur symbole d’énergie", "errore simbolo energia", "erro de símbolo de energia"],
	"text-error": ["textfehler", "error de texto", "erreur de texte", "errore di testo", "erro de texto"],
	"shifted-energy-cost": ["verschobene energiekosten", "coste de energía desplazado", "coût d’énergie décalé", "costo energia spostato", "custo de energia deslocado"],
	"japanese-back": ["japanische rückseite", "reverso japonés", "dos japonais", "retro giapponese", "verso japonês"],
	"no-e-reader": ["kein e-reader", "sin e-reader", "sans e-reader", "senza e-reader", "sem e-reader"],
	"rarity-error": ["seltenheitsfehler", "error de rareza", "erreur de rareté", "errore rarità", "erro de raridade"],
	glossy: ["hochglanz", "con brillo", "brillante", "patinato", "lustrosa"],
	"shadowless-red-cheek": ["schattenlose rote wange", "mejilla roja sin sombras", "sans ombre aux joues rouges", "guancia rossa senza ombre", "bochecha vermelha sem sombras"],
	"2019-copyright": ["copyright 2019"],
	"2020-copyright": ["copyright 2020"],
	"nintedo-error": ["nintedo-fehler", "error nintedo", "erreur nintedo", "errore nintedo", "erro de nintedo"],
	"1995-1998-copyright": ["copyright 1995-1998"],
	"no-rarity": ["ohne seltenheit", "sin rareza", "sans rareté", "senza rarità", "sem raridade"],
	"phanphy-error": ["phanphy-fehler", "error de phanphy", "erreur de phanphy", "errore di phanphy"],
	"peelable-ditto": ["abziehbares ditto", "ditto despegable", "ditto décollable", "ditto rimovibile", "ditto destacável"],
	"missing-retreat-cost": ["fehlende rückzugskosten", "coste de retirada ausente", "coût de retraite manquant", "costo di ritirata mancante"],
	"blue-border": ["bordure bleue"],
	// Stamps
	"1st-edition": ["1. auflage", "1ra edición", "1re édition", "1a edizione", "1ª edição"],
	"pre-release": ["vorveröffentlichung", "pre-lanzamiento", "pré-release", "pré-lançamento"],
	"set-logo": ["logo del set", "logo de la série", "logo set", "logo da coleção"],
	"pokemon-center": ["pokémon-center", "pokémon center"],
	staff: ["mitarbeiter", "personal", "equipe"],
	"pikachu-tail": ["pikachu-schwanz", "cola de pikachu", "queue de pikachu", "coda di pikachu", "cauda de pikachu"],
	"d-edition-error": ["d-edition fehler", "error de edición d", "erreur édition d", "errore edizione d", "erro de edição d"],
	"1st-edition-scratch-error": ["1. auflage kratzer fehler", "error de rasguño 1ra edición", "erreur de rayure 1re édition", "errore graffio 1a edizione", "erro de arranhão 1ª edição"],
	"1st-edition-error": ["1. auflage fehler", "error de 1ra edición", "erreur 1re édition", "errore 1a edizione", "erro 1ª edição"],
	"1st-movie": ["1. film", "1ra película", "1er film", "1° film", "1º filme"],
	"1st-movie-inverted": ["1. film (invertiert)", "1ra película (invertida)", "1er film (inversé)", "1° film (invertito)", "1º filme (invertido)"],
	"pokemon-4-ever": ["pokémon 4 ever"],
	"pokemon-center-ny": ["pokémon-center ny", "pokémon center ny"],
	winner: ["gewinner", "ganador", "gagnant", "vincitore", "vencedor"],
	"25th-celebration": ["25. jubiläum", "25º aniversario", "25e anniversaire", "25° anniversario", "25º aniversário"],
	"chris-fulop": ["chris fulop"],
	"tsuguyoshi-yamato": ["tsuguyoshi yamato"],
	"reed-weichler": ["reed weichler"],
	"kevin-nguyen": ["kevin nguyen"],
	"professor-program": ["professorenprogramm", "programa de profesor", "programme professeur", "programma professore", "programa professor"],
	"takashi-yoneda": ["takashi yoneda"],
	"michael-gonzalez": ["michael gonzalez"],
	"curran-hill": ["curran hill"],
	"jeremy-maron": ["jeremy maron"],
	"jimmy-ballard": ["jimmy ballard"],
	"miska-saari": ["miska saari"],
	"hiroki-yano": ["hiroki yano"],
	"jason-klaczynski": ["jason klaczynski"],
	"state-championships": ["landesmeisterschaften", "campeonatos estatales", "championnats régionaux", "campionati regionali", "campeonatos estaduais"],
	"national-championships": ["nationale meisterschaften", "campeonatos nacionales", "championnats nationaux", "campionati nazionali", "campeonatos nacionais"],
	"gym-challenge": ["arenen-herausforderung", "desafío de gimnasio", "défi d'arène", "sfida palestra", "desafio de ginásio"],
	"city-championships": ["stadtmeisterschaften", "campeonatos de ciudad", "championnats de ville", "campionati cittadini", "campeonatos municipais"],
	"jeremy-scharff-kim": ["jeremy scharff kim"],
	"destiny-deoxys": ["destiny deoxys"],
	"eb-games": ["eb games"],
	snowflake: ["schneeflocke"],
	champion: ["campeón", "campione", "campeão"],
	"master-ball-league": ["liga-master-ball", "ligue-master-ball", "lega-master-ball"],
	"ultra-ball-league": ["liga-ultra-ball", "ligue-ultra-ball", "lega-ultra-ball"],
	"poke-ball-league": ["liga-poke-ball", "ligue-poke-ball", "lega-poke-ball"],
	"great-ball-league": ["liga-great-ball", "ligue-great-ball", "lega-great-ball"],
	judge: ["richter", "juez", "juge", "giudice", "juiz"],
	"international-championship-europe": ["campeonato-internacional-europa", "championnat-international-europe", "campionato-internazionale-europa"],
	"international-championship-latin-america": ["campeonato-internacional-américa-latina", "championnat-international-amérique-latine", "campionato-internazionale-america-latina"],
	"international-championship-north-america": ["campeonato-internacional-américa-del-norte", "championnat-international-amérique-du-nord", "campionato-internazionale-america-del-nord", "campeonato-internacional-américa-do-norte"],
	"ace-trainer": ["ace trainer", "entraîneur d'as"],
	"game-on": ["pokémon game on!"],
	bulbasaur: ["bulbizarre"],
	squirtle: ["carapuce"],
	charmander: ["salamèche"],
	"grey-star": ["grauer stern", "estrella gris", "étoile grise", "estrela cinza"],
	"jose-cruz-galindo-resendiz": ["jose cruz galindo-resendiz"],
	"poketour-99": ["poketour 1999"],
	"fossil-museum": ["fossil museum"],
	"4th-place": ["4. platz", "4th puesto", "4e place", "4th posto", "4th lugar"],
	"3rd-place": ["3. platz", "3rd puesto", "3e place", "3rd posto", "3rd lugar"],
	"2nd-place": ["2. platz", "2nd puesto", "2e place", "2nd posto", "2nd lugar"],
	"1st-place": ["1. platz", "1st puesto", "1re place", "1st posto", "1st lugar"],
	"toys-r-us": ["toys r us"],
	"build-a-bear": ["build a bear"],
};

const ENGLISH = new Map(
	Object.entries(TRANSLATIONS).flatMap(([en, names]) => names.map((n): [string, string] => [n, en]))
);

function englishName(name: string): string {
	const lc = name.trim().toLowerCase();
	return ENGLISH.get(lc) ?? lc;
}

/** A printing with its names in English, whatever language the card is in. */
export function englishDetail(d: TcgdexVariantDetailed): TcgdexVariantDetailed {
	return {
		...d,
		type: englishName(d.type),
		subtype: d.subtype && englishName(d.subtype),
		stamp: d.stamp?.map(englishName),
		size: d.size && englishName(d.size),
	};
}

/** Every translated name inside a variant value, the longest first. Some have a space after them on TCGdex. */
const NAMES_IN_VALUE = new RegExp(
	`(^|-)(${[...ENGLISH.keys()]
		.sort((a, b) => b.length - a.length)
		.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
		.join("|")}) ?(?=-|$)`,
	"g"
);

/** Values stored with translated names start with the type, end in the size and are lowercase. */
const STORED = new RegExp(
	`^(?:${["normal", "holo", "reverse", "metal", "lenticular"]
		.flatMap((type) => [type, ...(TRANSLATIONS[type] ?? [])])
		.join("|")})-(?:.*-)?(?:${["standard", ...TRANSLATIONS.standard, "jumbo"].join("|")})$`
);

/**
 * English value of a variant stored before the names were translated back:
 * "reversa-estándar" → "reverse". Any other variant, such as a custom one, is
 * returned as it is.
 */
export function englishVariant(value: string): string {
	if (!STORED.test(value)) return value;
	return value
		.replace(NAMES_IN_VALUE, (_, dash: string, name: string) => dash + englishName(name))
		.replace(/-standard$/, "");
}
