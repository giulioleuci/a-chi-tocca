import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { useColorScheme } from "nativewind";
import { useMemo } from "react";
import { StyleSheet } from "react-native";

import type { AccentId } from "./domain/types";
import { materialColors } from "./scheme";
import { useSelected } from "./store/core";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Neutrals for web and iOS (global.css holds the same values); Android takes every colour from its Material 3 scheme.
const neutrals = {
  light: {
    background: "#fbfcfd",
    foreground: "#191c1e",
    card: "#eff1f3",
    cardForeground: "#191c1e",
    secondary: "#e6e8eb",
    secondaryForeground: "#191c1e",
    muted: "#e6e8eb",
    mutedForeground: "#44494e",
    destructive: "#ba1a1a",
    destructiveForeground: "#ffffff",
    border: "#c4c7cb",
    input: "#e1e3e6",
  },
  dark: {
    background: "#111416",
    foreground: "#e1e3e5",
    card: "#1d2022",
    cardForeground: "#e1e3e5",
    secondary: "#272a2d",
    secondaryForeground: "#e1e3e5",
    muted: "#272a2d",
    mutedForeground: "#c3c7cb",
    destructive: "#ffb4ab",
    destructiveForeground: "#690005",
    border: "#43474b",
    input: "#323538",
  },
} as const;

interface AccentRoles {
  primary: string;
  primaryForeground: string;
  primaryContainer: string;
  primaryContainerForeground: string;
}

export type ColorScheme = keyof typeof neutrals;
export type ThemeColors = { [K in keyof (typeof neutrals)["light"]]: string } & AccentRoles;

const roles = (primary: string, primaryForeground: string, primaryContainer: string, primaryContainerForeground: string): AccentRoles => ({
  primary,
  primaryForeground,
  primaryContainer,
  primaryContainerForeground,
});

/** The colours the teacher can pick: the Material seed, and the accent roles where there is no Material. */
export const accents: Record<AccentId, { seed: string; light: AccentRoles; dark: AccentRoles }> = {
  lavagna: {
    seed: "#1e5b46",
    light: roles("#1e6a50", "#ffffff", "#a9f2d0", "#002116"),
    dark: roles("#8dd5b5", "#003828", "#00513b", "#a9f2d0"),
  },
  ardesia: {
    seed: "#2f4a63",
    light: roles("#3a608a", "#ffffff", "#d1e4ff", "#001d35"),
    dark: roles("#a3c9f8", "#00325a", "#204871", "#d1e4ff"),
  },
  oltremare: {
    seed: "#1d4f91",
    light: roles("#255ea6", "#ffffff", "#d5e3ff", "#001b3c"),
    dark: roles("#a7c8ff", "#003061", "#004689", "#d5e3ff"),
  },
  prugna: {
    seed: "#6a2f6b",
    light: roles("#854b86", "#ffffff", "#ffd6fa", "#36033a"),
    dark: roles("#f7b0f4", "#501c54", "#6a336c", "#ffd6fa"),
  },
  terracotta: {
    seed: "#9a3d1f",
    light: roles("#9a4527", "#ffffff", "#ffdbd0", "#3a0b00"),
    dark: roles("#ffb59e", "#5d1900", "#7b2f12", "#ffdbd0"),
  },
  grafite: {
    seed: "#33383d",
    light: roles("#50606e", "#ffffff", "#d4e4f5", "#0d1d29"),
    dark: roles("#b8c8d9", "#22323f", "#394856", "#d4e4f5"),
  },
};

// Built once per accent and scheme, so a component gets the same object until one of them changes.
const cache = new Map<string, ThemeColors>();

function colorsFor(accent: AccentId, scheme: ColorScheme): ThemeColors {
  const key = `${accent} ${scheme}`;
  let colors = cache.get(key);
  if (!colors) {
    colors = { ...neutrals[scheme], ...accents[accent][scheme], ...materialColors(accents[accent].seed, scheme) };
    cache.set(key, colors);
  }
  return colors;
}

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useAccent(): AccentId {
  return useSelected((state) => state.settings.accent);
}

export function useThemeColors(): ThemeColors {
  return colorsFor(useAccent(), useAppColorScheme());
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

/** The colours as the CSS variables the `bg-…` and `text-…` utilities read: `cardForeground` is `--card-foreground`. */
export function themeVariables(colors: ThemeColors): Record<string, string> {
  return Object.fromEntries(
    Object.entries(colors).map(([name, hex]) => [`--${name.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`)}`, channels(hex)]),
  );
}

export function useNavigationTheme(): Theme {
  const scheme = useAppColorScheme();
  const colors = useThemeColors();
  return useMemo(
    () => ({
      ...(scheme === "dark" ? DarkTheme : DefaultTheme),
      colors: {
        primary: colors.primary,
        background: colors.background,
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
        notification: colors.destructive,
      },
    }),
    [scheme, colors],
  );
}
