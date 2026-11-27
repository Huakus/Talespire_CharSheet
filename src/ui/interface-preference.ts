import { SymbiotePreferences } from "./symbiote-preferences";

export type InterfaceVersion = "classic" | "next";
export type InterfaceRole = "gm" | "player";
export type InterfaceChoice = InterfaceVersion | "default";
const preferenceKey = "interface-version";

export function interfaceChoice(preferences: SymbiotePreferences, role: InterfaceRole = "player"): InterfaceChoice {
  // Existing explicit choices remain valid until this role makes its own choice.
  const value = preferences.get(`${preferenceKey}:${role}`) ?? preferences.get(preferenceKey);
  return value === "classic" || value === "next" ? value : "default";
}

export function preferredInterface(preferences: SymbiotePreferences, role: InterfaceRole = "player"): InterfaceVersion {
  const choice = interfaceChoice(preferences, role);
  return choice === "default" ? role === "gm" ? "classic" : "next" : choice;
}

/** Recovery overrides only the presentation, never the campaign or permissions. */
export function startupInterface(preferences: SymbiotePreferences, search: string, role: InterfaceRole = "player"): InterfaceVersion {
  return new URLSearchParams(search).get("ui") === "classic" ? "classic" : preferredInterface(preferences, role);
}

export function saveInterfacePreference(preferences: SymbiotePreferences, version: InterfaceChoice, role: InterfaceRole = "player"): boolean {
  preferences.set(`${preferenceKey}:${role}`, version);
  return preferences.get(`${preferenceKey}:${role}`) === version;
}
