import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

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

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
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

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
