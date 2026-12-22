import { Pressable, Text, View } from "react-native";

import { useMaterial } from "@/lib/material";
import { useThemeColors } from "@/lib/theme";

import type { ToggleProps } from "./types";

/** Quick view's copy of the Android switch row: the whole row toggles. */
export function Toggle({ label, detail, value, onChange, disabled, tint }: ToggleProps) {
  const c = useThemeColors();
  const m = useMaterial();
  const outline = m?.outline.slice(0, 7) ?? c.mutedForeground;
  const thumb = value ? 24 : 16;
  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={value}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={{ flexDirection: "row", alignItems: "center", gap: 16, minHeight: 48, opacity: disabled ? 0.38 : 1 }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, lineHeight: 24, color: c.foreground }}>{label}</Text>
        {detail ? <Text style={{ fontSize: 14, lineHeight: 20, color: c.mutedForeground }}>{detail}</Text> : null}
      </View>
      <View
        style={{
          width: 52,
          height: 32,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: value ? (tint ?? c.primary) : outline,
          backgroundColor: value ? (tint ?? c.primary) : c.input,
          justifyContent: "center",
          alignItems: value ? "flex-end" : "flex-start",
          paddingHorizontal: value ? 2 : 6,
        }}
      >
        <View style={{ width: thumb, height: thumb, borderRadius: thumb / 2, backgroundColor: value ? c.primaryForeground : outline }} />
      </View>
    </Pressable>
  );
}
