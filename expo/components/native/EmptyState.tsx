import { SymbolView } from "expo-symbols";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { materialSymbol } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

import type { EmptyStateProps } from "./types";

/** Quick view's copy of the Android empty state: the symbol on a tonal shape, a headline, a line of body, one button. */
export function EmptyState({ title, systemImage, description, action }: EmptyStateProps) {
  const c = useThemeColors();
  const symbol = systemImage ? materialSymbol(systemImage) : undefined;
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.margin }}>
      {symbol ? (
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 32,
            marginBottom: 24,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: c.primaryContainer,
          }}
        >
          <SymbolView name={{ web: symbol }} size={48} tintColor={c.primaryContainerForeground} />
        </View>
      ) : null}
      <Text accessibilityRole="header" style={{ fontSize: 24, lineHeight: 32, fontWeight: "500", color: c.foreground, textAlign: "center" }}>
        {title}
      </Text>
      {description ? (
        <Text style={{ marginTop: 8, maxWidth: 360, fontSize: 16, lineHeight: 24, color: c.mutedForeground, textAlign: "center" }}>
          {description}
        </Text>
      ) : null}
      {action ? (
        <Button className="mt-6" onPress={action.onPress}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}
