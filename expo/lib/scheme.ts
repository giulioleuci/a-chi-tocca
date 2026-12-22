import type { ThemeColors } from "./theme";

/** iOS keeps the theme's own colours. */
export function materialColors(_seed: string, _scheme: "light" | "dark"): Partial<ThemeColors> {
  return {};
}
