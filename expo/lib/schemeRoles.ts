import type { MaterialColors } from "@expo/ui/jetpack-compose";

import type { ThemeColors } from "./theme";

/** The app's colour roles taken from a Material 3 scheme. */
export function rolesFromMaterial(m: MaterialColors): Partial<ThemeColors> {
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
