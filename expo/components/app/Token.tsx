import { Text, View } from "react-native";

import { useThemeColors } from "@/lib/theme";

interface TokenProps {
  number: number;
  /** onContainer: on the drawn student's card; quiet: for a student whose round is done. */
  tone?: "default" | "onContainer" | "quiet";
  size?: number;
}

/** A student's place in the class register. */
export function Token({ number, tone = "default", size = 32 }: TokenProps) {
  const c = useThemeColors();
  const color = tone === "onContainer" ? c.primaryContainerForeground : tone === "quiet" ? c.mutedForeground : c.primary;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 1.5,
        borderColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.44, fontWeight: "700", color, fontVariant: ["tabular-nums"] }}>{number}</Text>
    </View>
  );
}
