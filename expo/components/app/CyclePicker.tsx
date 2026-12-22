import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView, Text } from "react-native";

import type { CycleSummary } from "@/lib/domain/cycles";
import { tick } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { cycleTitle } from "@/lib/log";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

interface CyclePickerProps {
  /** The list's active rounds. */
  cycles: CycleSummary[];
  onSelect: (cycleNumber: number) => void;
  onAdd: () => void;
}

/** The active rounds of a list, chalked on the blackboard: tap one to draw from it, or the plus to start another. */
export function CyclePicker({ cycles, onSelect, onAdd }: CyclePickerProps) {
  const c = useThemeColors();
  const { t } = useTranslation();
  const chip = { minHeight: 44, borderRadius: 22, justifyContent: "center", borderWidth: 1.5 } as const;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}
      style={{ flexGrow: 0 }}
    >
      {cycles.map((cycle) => (
        <Pressable
          key={cycle.cycleNumber}
          accessibilityRole="tab"
          aria-selected={cycle.current}
          onPress={() => {
            if (cycle.current) return;
            tick();
            onSelect(cycle.cycleNumber);
          }}
          className="active:opacity-80"
          style={{
            ...chip,
            paddingHorizontal: 16,
            borderColor: cycle.current ? c.chalkAccent : c.boardButton,
            backgroundColor: cycle.current ? c.chalkAccent : "transparent",
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: cycle.current ? "700" : "500", color: cycle.current ? c.board : c.chalk }}>
            {cycleTitle(cycle)}
          </Text>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("cycles.new")}
        onPress={onAdd}
        className="active:opacity-80"
        style={{ ...chip, minWidth: 44, alignItems: "center", borderColor: c.boardButton, backgroundColor: c.boardButton }}
      >
        <SymbolView {...symbolProps("plus")} size={20} tintColor={c.chalk} />
      </Pressable>
    </ScrollView>
  );
}
