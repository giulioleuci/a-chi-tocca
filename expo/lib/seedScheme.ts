import type { MaterialColors } from "@expo/ui/jetpack-compose";
import { argbFromHex, Hct, hexFromArgb, MaterialDynamicColors, SchemeTonalSpot } from "@material/material-color-utilities";

const tokens = [
  "primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "inversePrimary",
  "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
  "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer",
  "background", "onBackground", "surface", "onSurface", "surfaceVariant", "onSurfaceVariant", "surfaceTint",
  "inverseSurface", "inverseOnSurface", "error", "onError", "errorContainer", "onErrorContainer",
  "outline", "outlineVariant", "scrim", "surfaceBright", "surfaceDim",
  "surfaceContainer", "surfaceContainerHigh", "surfaceContainerHighest", "surfaceContainerLow", "surfaceContainerLowest",
  "primaryFixed", "primaryFixedDim", "onPrimaryFixed", "onPrimaryFixedVariant",
  "secondaryFixed", "secondaryFixedDim", "onSecondaryFixed", "onSecondaryFixedVariant",
  "tertiaryFixed", "tertiaryFixedDim", "onTertiaryFixed", "onTertiaryFixedVariant",
] as const;

type Dynamic = Record<(typeof tokens)[number], { getArgb(scheme: SchemeTonalSpot): number }>;

const cache = new Map<string, MaterialColors>();

/**
 * The Material 3 scheme Android builds for a seed (tonal spot, standard contrast), computed in JavaScript,
 * so Quick view shows the phone's colours.
 */
export function seedScheme(seed: string, scheme: "light" | "dark"): MaterialColors {
  const key = `${seed} ${scheme}`;
  let colors = cache.get(key);
  if (!colors) {
    const tonal = new SchemeTonalSpot(Hct.fromInt(argbFromHex(seed)), scheme === "dark", 0);
    const dynamic = MaterialDynamicColors as unknown as Dynamic;
    colors = Object.fromEntries(
      tokens.map((token) => [token, `${hexFromArgb(dynamic[token].getArgb(tonal)).toUpperCase()}FF`]),
    ) as unknown as MaterialColors;
    cache.set(key, colors);
  }
  return colors;
}
