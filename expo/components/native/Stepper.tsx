import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { tick } from "@/lib/haptics";
import { useMaterial } from "@/lib/material";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

import type { StepperProps } from "./types";

/** Quick view's copy of the Android stepper: the value and a pair of round tonal buttons. */
export function Stepper({ label, detail, value, min = 0, max = 99, step = 1, onChange, format = String }: StepperProps) {
  const c = useThemeColors();
  const m = useMaterial();
  const shown = format(value);
  const set = (v: number) => {
    const next = Math.min(max, Math.max(min, v));
    if (next === value) return;
    tick();
    onChange(next);
  };
  const button = (sign: 1 | -1) => {
    const off = sign > 0 ? value >= max : value <= min;
    return (
      <Pressable
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        disabled={off}
        onPress={() => set(value + sign * step)}
        // A static style: NativeWind's Pressable drops the function form, and the button's size with it.
        style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center", opacity: off ? 0.38 : 1 }}
        className="active:opacity-50"
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: off ? c.muted : (m?.secondaryContainer ?? c.muted),
          }}
        >
          <SymbolView {...symbolProps(sign > 0 ? "plus" : "minus")} size={24} tintColor={m?.onSecondaryContainer ?? c.foreground} />
        </View>
      </Pressable>
    );
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: shown }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === "increment" ? step : -step))}
      style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
    >
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, lineHeight: 24, color: c.foreground }}>{label}</Text>
        {detail ? <Text style={{ fontSize: 14, lineHeight: 20, color: c.mutedForeground }}>{detail}</Text> : null}
      </View>
      <Text style={{ fontSize: 16, fontWeight: "500", color: c.foreground, fontVariant: ["tabular-nums"] }}>{shown}</Text>
      <View style={{ flexDirection: "row" }}>
        {button(-1)}
        {button(1)}
      </View>
    </View>
  );
}
