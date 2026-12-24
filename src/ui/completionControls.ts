/** Parts of the blocks that show what is owned and what is missing. */
import type { CompletionPart } from "../completion";

/** A language list like "en, fr", or "any". */
export function parseLanguages(text: string): string[] | "any" | undefined {
	const list = text.toLowerCase().split(/[\s,]+/).filter(Boolean);
	if (list.some((l) => l === "any" || l === "all")) return "any";
	return list.length ? list : undefined;
}

export function progressRow(parent: HTMLElement, label: string, { owned, total }: CompletionPart): void {
	const row = parent.createEl("label", { cls: "pokemon-set-bar-row" });
	row.createSpan({ cls: "pokemon-set-bar-label", text: label });
	const bar = row.createEl("progress");
	bar.max = Math.max(total, 1);
	bar.value = owned;
	const pct = total ? (owned / total) * 100 : 0;
	row.createSpan({ cls: "pokemon-set-bar-value", text: `${owned}/${total} (${pct.toFixed(1)}%)` });
}

/** Buttons of which one is on. `label` names the group for screen readers. */
export function toggle<T extends string>(
	parent: HTMLElement,
	label: string,
	options: Record<T, string>,
	current: T,
	onPick: (value: T) => void
): void {
	const group = parent.createDiv({ cls: "pokemon-set-toggle", attr: { role: "group", "aria-label": label } });
	const buttons = (Object.entries(options) as [T, string][]).map(([value, text]) => {
		const button = group.createEl("button", { text });
		button.onclick = () => {
			if (current === value) return;
			current = value;
			mark();
			onPick(value);
		};
		return { value, button };
	});
	const mark = (): void => {
		for (const { value, button } of buttons) {
			button.toggleClass("mod-cta", value === current);
			button.setAttribute("aria-pressed", String(value === current));
		}
	};
	mark();
}
