/** Codes and ids that start with a digit ("30C", "30th-c"; "2x" is a quantity) and those of trainer kits ("tk-sm-l"). */
export const UNUSUAL_CODE = String.raw`(?!\d{1,3}[xX])\d{1,4}[A-Za-z][A-Za-z0-9.]{0,7}(?:-[A-Za-z]{1,2})?|tk(?:-[A-Za-z]+){2}`;
/** Codes that can have the number right after them. */
export const GLUED_CODE = String.raw`[A-Za-z]{2,4}|(?!\d+[xX])\d{1,2}[A-Za-z]{1,3}`;
export const CARD_NUMBER = String.raw`[A-Za-z]{0,3}\d{1,4}[A-Za-z]?`;

/** "DRI 062", "dri-062", "sv10-021", "30C 138": a set code or id, a separator and a number. */
const SEPARATED = new RegExp(String.raw`^([A-Za-z][A-Za-z0-9.]{1,7}|${UNUSUAL_CODE})[\s-]+(${CARD_NUMBER})$`);
/** "DRI062", "30C138". */
const GLUED = new RegExp(String.raw`^(${GLUED_CODE})(\d{1,4})$`);

/** The set code or id and the number in a search text, if that is what it is. */
export function setAndNumber(text: string): { code: string; num: string } | null {
	const match = text.trim().match(SEPARATED) ?? text.trim().match(GLUED);
	return match && { code: match[1], num: match[2] };
}
