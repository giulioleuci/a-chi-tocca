import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

import { space, useThemeColors } from "./theme";

/** Header colours every Stack in the app shares. */
export function useStackHeader(): NativeStackNavigationOptions {
  const c = useThemeColors();
  return {
    headerShadowVisible: false,
    headerStyle: Platform.OS === "web" ? { backgroundColor: c.background } : undefined,
    headerTintColor: c.primary,
    headerTitleStyle: { color: c.foreground },
    headerLargeTitleStyle: { color: c.foreground },
    contentStyle: { backgroundColor: c.background },
  };
}

/** Bottom padding for a tab screen's scroll content under a native header: the tab bar is cleared by the system on phones. */
export function useTabBottomPadding(): number {
  return useTabBarClearance() + space.margin;
}

/** Bottom padding for a tab screen that draws edge to edge itself, without a native header. */
export function useEdgeBottomPadding(): number {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return Platform.OS === "ios" ? insets.bottom + 96 : clearance + space.margin;
}

export function plural<One extends string, Other extends string>(n: number, one: One, other: Other): One | Other {
  return n === 1 ? one : other;
}
