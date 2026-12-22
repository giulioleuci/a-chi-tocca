import type { BottomTabBarProps } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useMaterial } from "@/lib/material";
import { tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";

const BAR_HEIGHT = 80;

/** The bar sits under the screens, not over them, so their content needs no extra space. */
export function useTabBarClearance(): number {
  return 0;
}

/** Quick view's copy of Android's Material 3 navigation bar, so the preview looks like the phone. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useThemeColors();
  const m = useMaterial();
  const insets = useSafeAreaInsets();
  useToastClearance(BAR_HEIGHT);
  const indicator = m?.secondaryContainer ?? c.primaryContainer;
  const onIndicator = m?.onSecondaryContainer ?? c.primaryContainerForeground;
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: c.card, paddingBottom: insets.bottom }}>
      {state.routes.map((route) => {
        const { options } = descriptors[route.key];
        const tab = tabs.find((item) => item.name === route.name);
        if (!tab) return null;
        const focused = state.routes[state.index]?.key === route.key;
        const label = options.title ?? tab.title;
        const onPress = () => {
          const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            aria-selected={focused}
            accessibilityLabel={label}
            onPress={onPress}
            style={{ flex: 1, height: BAR_HEIGHT, alignItems: "center", justifyContent: "center", gap: 4 }}
          >
            <View
              style={{
                width: 64,
                height: 32,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: focused ? indicator : "transparent",
              }}
            >
              <SymbolView name={{ web: tab.web }} tintColor={focused ? onIndicator : c.mutedForeground} size={24} />
            </View>
            <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, fontWeight: "500", color: focused ? c.foreground : c.mutedForeground }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
