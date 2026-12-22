import { SymbolView } from "expo-symbols";
import { Pressable, ScrollView } from "react-native";

import { Text } from "@/components/ui/Text";
import type { CycleSummary } from "@/lib/domain/cycles";
import { tick } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { cycleTitle } from "@/lib/log";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface CyclePickerProps {
  /** The list's active rounds. */
  cycles: CycleSummary[];
  onSelect: (cycleNumber: number) => void;
  onAdd: () => void;
}

/** The active rounds of a list as filter chips: tap one to draw from it, or the plus to start another. */
export function CyclePicker({ cycles, onSelect, onAdd }: CyclePickerProps) {
  const c = useThemeColors();
  const { t } = useTranslation();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      contentContainerStyle={{ gap: space.stack }}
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
          className={cn("min-h-[48px] justify-center rounded-control border px-inset active:opacity-80", cycle.current ? "border-transparent" : "border-border")}
          style={cycle.current ? { backgroundColor: c.primaryContainer } : undefined}
        >
          <Text className="text-sm font-medium" style={{ color: cycle.current ? c.primaryContainerForeground : c.foreground }}>
            {cycleTitle(cycle)}
          </Text>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("cycles.new")}
        onPress={onAdd}
        className="min-h-[48px] min-w-[48px] items-center justify-center rounded-control border border-border active:opacity-80"
      >
        <SymbolView {...symbolProps("plus")} size={20} tintColor={c.primary} />
      </Pressable>
    </ScrollView>
  );
}
