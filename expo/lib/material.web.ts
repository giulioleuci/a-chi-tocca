import type { MaterialColors } from "@expo/ui/jetpack-compose";

import { seedScheme } from "./seedScheme";
import { accents, useAccent, useAppColorScheme } from "./theme";

/** Quick view draws the Android look, so it gets the same Material 3 palette. */
export function useMaterial(): MaterialColors | null {
  return seedScheme(accents[useAccent()].seed, useAppColorScheme());
}
