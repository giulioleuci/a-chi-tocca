import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { useMemo } from "react";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

import type { AccentId } from "./domain/types";
import { useSelected } from "./store/core";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#14201b",
    card: "#f3f5f4",
    cardForeground: "#14201b",
    primary: "#1e5b46",
    primaryForeground: "#ffffff",
    secondary: "#eceeed",
    secondaryForeground: "#14201b",
    muted: "#eceeed",
    mutedForeground: "#56625c",
    destructive: "#c4281c",
    destructiveForeground: "#ffffff",
    border: "#e1e5e3",
    input: "#eceeed",
    board: "#1f4d3d",
    boardPanel: "#2b5c4a",
    boardButton: "#3a6b59",
    chalk: "#f5f2ea",
    chalkMuted: "#bdd0c7",
    chalkAccent: "#f2d675",
  },
  dark: {
    background: "#0e1512",
    foreground: "#f1f5f3",
    card: "#18211d",
    cardForeground: "#f1f5f3",
    primary: "#7fd1ae",
    primaryForeground: "#0b1f17",
    secondary: "#222c27",
    secondaryForeground: "#f1f5f3",
    muted: "#222c27",
    mutedForeground: "#a3afa9",
    destructive: "#ff6b5e",
    destructiveForeground: "#1a0503",
    border: "#2a342f",
    input: "#222c27",
    board: "#1f4d3d",
    boardPanel: "#2b5c4a",
    boardButton: "#3a6b59",
    chalk: "#f5f2ea",
    chalkMuted: "#bdd0c7",
    chalkAccent: "#f2d675",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = { [K in keyof (typeof palette)["light"]]: string };

// The chalked names: the handwriting Italian schools teach.
export const chalkFont = "PlaywriteITModerna_400Regular";

type AccentColors = Pick<ThemeColors, "primary" | "primaryForeground" | "board" | "boardPanel" | "boardButton" | "chalkMuted">;

const boardOf = (board: string, boardPanel: string, boardButton: string, chalkMuted: string) => ({ board, boardPanel, boardButton, chalkMuted });

/**
 * The colours the teacher can pick: each one recolours the blackboard and the app's one accent, in light and in dark.
 * "lavagna" is the palette above.
 */
export const accents: Record<AccentId, Record<ColorScheme, AccentColors>> = (() => {
  const make = (lightPrimary: string, darkPrimary: string, darkInk: string, board: ReturnType<typeof boardOf>) => ({
    light: { primary: lightPrimary, primaryForeground: palette.light.primaryForeground, ...board },
    dark: { primary: darkPrimary, primaryForeground: darkInk, ...board },
  });
  return {
    lavagna: make("#1e5b46", "#7fd1ae", "#0b1f17", boardOf("#1f4d3d", "#2b5c4a", "#3a6b59", "#bdd0c7")),
    ardesia: make("#2f4a63", "#9cc3e6", "#0c1a27", boardOf("#2a3d50", "#364b60", "#445b72", "#c0cedb")),
    oltremare: make("#1d4f91", "#8fbcf5", "#081a33", boardOf("#1c3f6e", "#284d7f", "#375d90", "#bccde3")),
    prugna: make("#6a2f6b", "#dba6dc", "#2a0c2b", boardOf("#4c2a4f", "#5b3860", "#6b4770", "#d3c0d5")),
    terracotta: make("#9a3d1f", "#f0a889", "#331006", boardOf("#6b3524", "#7b4331", "#8b5240", "#dcc5bb")),
    grafite: make("#33383d", "#c9ced3", "#14171a", boardOf("#26292c", "#34383c", "#43484d", "#c4c8cc")),
  };
})();

function colorsFor(accent: AccentId, scheme: ColorScheme): ThemeColors {
  return { ...palette[scheme], ...accents[accent][scheme] };
}

// Built once, so a component gets the same object until the accent or the scheme changes.
const themed = Object.fromEntries(
  Object.keys(accents).map((accent) => [
    accent,
    { light: colorsFor(accent as AccentId, "light"), dark: colorsFor(accent as AccentId, "dark") },
  ]),
) as Record<AccentId, Record<ColorScheme, ThemeColors>>;

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useAccent(): AccentId {
  return useSelected((state) => state.settings.accent);
}

export function useThemeColors(): ThemeColors {
  return themed[useAccent()][useAppColorScheme()];
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

/** The accent as the CSS variables the `bg-primary` and `text-primary` utilities read. */
export function accentVariables(accent: AccentId, scheme: ColorScheme): Record<"--primary" | "--primary-foreground", string> {
  const colors = accents[accent][scheme];
  return { "--primary": channels(colors.primary), "--primary-foreground": channels(colors.primaryForeground) };
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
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
