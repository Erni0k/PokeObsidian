/** "DRI 062", "dri-062", "sv10-021": a set code or id, a separator and a number. */
const SEPARATED = /^([A-Za-z][A-Za-z0-9.]{1,7})[\s-]+([A-Za-z]{0,3}\d{1,4}[A-Za-z]?)$/;
/** "DRI062": a code of letters with the number right after it. */
const GLUED = /^([A-Za-z]{2,4})(\d{1,4})$/;

/** The set code or id and the number in a search text, if that is what it is. */
export function setAndNumber(text: string): { code: string; num: string } | null {
	const match = text.trim().match(SEPARATED) ?? text.trim().match(GLUED);
	return match && { code: match[1], num: match[2] };
}
