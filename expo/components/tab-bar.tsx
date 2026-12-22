import type { BottomTabBarProps } from "expo-router/js-tabs";

/** Bottom space a tab screen's scroll content needs to clear the tab bar. Every tab bar insets the content itself. */
export function useTabBarClearance(): number {
  return 0;
}

/** Drawn in Quick view only; the phones use `NativeTabs`. */
export function TabBar(_props: BottomTabBarProps) {
  return null;
}
