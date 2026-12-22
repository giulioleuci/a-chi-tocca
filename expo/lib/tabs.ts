import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { translate } from "./i18n";

export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

/** The app's places, in order. Both tab layouts map over this list. */
export const tabs: AppTab[] = [
  { name: "(home)", title: translate("tab.home"), sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "classi", title: translate("tab.classes"), sf: { default: "person.3", selected: "person.3.fill" }, md: "groups", web: "groups" },
  { name: "storico", title: translate("tab.history"), sf: { default: "clock", selected: "clock.fill" }, md: "history", web: "history" },
];
