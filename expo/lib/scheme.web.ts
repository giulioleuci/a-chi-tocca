import { rolesFromMaterial } from "./schemeRoles";
import { seedScheme } from "./seedScheme";
import type { ThemeColors } from "./theme";

/** Quick view shows the colours the Android phone shows for the seed. */
export function materialColors(seed: string, scheme: "light" | "dark"): Partial<ThemeColors> {
  return rolesFromMaterial(seedScheme(seed, scheme));
}
