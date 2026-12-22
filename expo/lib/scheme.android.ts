import { getMaterialColors } from "@expo/ui/jetpack-compose";

import type { ThemeColors } from "./theme";

/** Every colour of the app from Android's Material 3 scheme for the seed. */
export function materialColors(seed: string, scheme: "light" | "dark"): Partial<ThemeColors> {
  const m = getMaterialColors({ seedColor: seed, scheme });
  const hex = (color: string) => color.slice(0, 7);
  return {
    background: hex(m.surface),
    foreground: hex(m.onSurface),
    card: hex(m.surfaceContainer),
    cardForeground: hex(m.onSurface),
    primary: hex(m.primary),
    primaryForeground: hex(m.onPrimary),
    primaryContainer: hex(m.primaryContainer),
    primaryContainerForeground: hex(m.onPrimaryContainer),
    secondary: hex(m.surfaceContainerHigh),
    secondaryForeground: hex(m.onSurface),
    muted: hex(m.surfaceContainerHigh),
    mutedForeground: hex(m.onSurfaceVariant),
    destructive: hex(m.error),
    destructiveForeground: hex(m.onError),
    border: hex(m.outlineVariant),
    input: hex(m.surfaceContainerHighest),
  };
}
