import { getMaterialColors } from "@expo/ui/jetpack-compose";

import { rolesFromMaterial } from "./schemeRoles";
import type { ThemeColors } from "./theme";

/** Every colour of the app from Android's Material 3 scheme for the seed. */
export function materialColors(seed: string, scheme: "light" | "dark"): Partial<ThemeColors> {
  return rolesFromMaterial(getMaterialColors({ seedColor: seed, scheme }));
}
