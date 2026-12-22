import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { useMaterial } from "@/lib/material";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

import type { SegmentedControlProps } from "./types";

/** Quick view's copy of Android's segmented buttons: outlined, the chosen one filled and ticked. */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const c = useThemeColors();
  const m = useMaterial();
  const outline = m?.outline.slice(0, 7) ?? c.mutedForeground;
  const onSelected = m?.onSecondaryContainer ?? c.foreground;
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: "row", minHeight: 44, borderRadius: 22, borderWidth: 1, borderColor: outline, overflow: "hidden" }}
    >
      {options.map((o, index) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            aria-selected={selected}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1,
              minHeight: 44,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              paddingHorizontal: 4,
              borderLeftWidth: index === 0 ? 0 : 1,
              borderLeftColor: outline,
              backgroundColor: selected ? (m?.secondaryContainer ?? c.muted) : "transparent",
            }}
          >
            {selected ? <SymbolView {...symbolProps("checkmark")} size={16} tintColor={onSelected} /> : null}
            <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 14, lineHeight: 20, fontWeight: "500", color: selected ? onSelected : c.foreground }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
