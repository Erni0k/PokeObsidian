/** Where cards are kept: free text such as "Binder 2, p. 5", several places separated by semicolons. */

/** A location that is safe in a table cell: one line, without comment marks that would hide the text after them. */
export function cleanLocation(text: string | undefined): string | undefined {
	return text?.replace(/<!--|-->|%%+/g, " ").replace(/\s+/g, " ").trim() || undefined;
}

/** "Binder 2; Box 1" → ["Binder 2", "Box 1"] */
export function placesIn(location: string | undefined): string[] {
	return (location ?? "").split(";").map((place) => place.trim()).filter(Boolean);
}

/** `places` without those that differ only in case from an earlier one. */
export function uniquePlaces(places: string[]): string[] {
	const seen = new Set<string>();
	return places.filter((place) => {
		const key = place.toLowerCase();
		return !seen.has(key) && seen.add(key);
	});
}

/** Every place in `locations`, once; for rows that become one. */
export function mergeLocations(...locations: (string | undefined)[]): string | undefined {
	return uniquePlaces(locations.flatMap(placesIn)).join("; ") || undefined;
}

/** Natural order, so that "p. 9" comes before "p. 10". */
export function compareLocations(a: string, b: string): number {
	return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

/**
 * The `places` that fit what is typed after the last semicolon of `text`,
 * without those already in it. None before something is typed: the list would
 * cover the button below the field as soon as the window opens.
 */
export function suggestPlaces(places: string[], text: string): string[] {
	const parts = text.split(";").map((part) => part.trim().toLowerCase());
	const typed = parts[parts.length - 1];
	if (!typed) return [];
	return places.filter((place) => place.toLowerCase().includes(typed) && !parts.includes(place.toLowerCase()));
}

/** `text` with `place` instead of what is typed after its last semicolon. */
export function completePlace(text: string, place: string): string {
	return [...placesIn(text.split(";").slice(0, -1).join(";")), place].join("; ");
}
