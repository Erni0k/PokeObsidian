import { AbstractInputSuggest, Setting } from "obsidian";
import type PokemonCollectionPlugin from "../main";
import { completePlace, suggestPlaces } from "../location";

/** Suggests the places already used in the collection. */
class LocationSuggest extends AbstractInputSuggest<string> {
	private plugin: PokemonCollectionPlugin;
	/** Read on first use, since it takes every note of the collection. */
	private places?: Promise<string[]>;
	private onPick: (location: string) => void;
	private initial: string;

	constructor(plugin: PokemonCollectionPlugin, inputEl: HTMLInputElement, onPick: (location: string) => void) {
		super(plugin.app, inputEl);
		this.plugin = plugin;
		this.onPick = onPick;
		this.initial = inputEl.value;
	}

	async getSuggestions(query: string): Promise<string[]> {
		// Focusing the field asks too, and the list would cover the buttons below it.
		if (query === this.initial) return [];
		this.places ??= this.plugin.collection.places().catch((err) => {
			console.error("[pokemon-collection] could not read the locations", err);
			return [];
		});
		return suggestPlaces(await this.places, query);
	}

	renderSuggestion(place: string, el: HTMLElement): void {
		el.setText(place);
	}

	selectSuggestion(place: string): void {
		const location = completePlace(this.getValue(), place);
		this.setValue(location);
		this.close();
		this.onPick(location);
	}
}

/** A "Location" text field with suggestions. */
export function locationField(
	parent: HTMLElement,
	plugin: PokemonCollectionPlugin,
	value: string,
	onChange: (location: string) => void
): Setting {
	return new Setting(parent)
		.setName("Location")
		.setDesc("A binder page, a box or any other place. Separate several places with a semicolon.")
		.addText((t) => {
			t.setPlaceholder("Binder 2, p. 5").setValue(value).onChange(onChange);
			t.inputEl.setAttribute("aria-label", "Location");
			new LocationSuggest(plugin, t.inputEl, onChange);
		});
}

/** The {@link locationField} of a window that adds cards; only there when the location column is on. */
export function addLocationField(
	parent: HTMLElement,
	plugin: PokemonCollectionPlugin,
	onChange: (location: string) => void
): Setting | undefined {
	return plugin.settings.locationColumn ? locationField(parent, plugin, "", onChange) : undefined;
}
