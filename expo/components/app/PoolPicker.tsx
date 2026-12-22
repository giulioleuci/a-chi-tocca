import { Pressable, ScrollView } from "react-native";

import { Text } from "@/components/ui/Text";
import { tick } from "@/lib/haptics";
import { poolLabel, type PoolInfo } from "@/lib/selectors";
import { space, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface PoolPickerProps {
  pools: PoolInfo[];
  selected: string | null;
  onSelect: (key: string) => void;
}

/** The teacher's lists as filter chips, side by side: the row runs off the edge and scrolls. */
export function PoolPicker({ pools, selected, onSelect }: PoolPickerProps) {
  const c = useThemeColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      contentContainerStyle={{ paddingHorizontal: space.margin, gap: space.stack }}
      style={{ flexGrow: 0 }}
    >
      {pools.map((pool) => {
        const active = pool.key === selected;
        return (
          <Pressable
            key={pool.key}
            accessibilityRole="tab"
            aria-selected={active}
            onPress={() => {
              if (!active) tick();
              onSelect(pool.key);
            }}
            className={cn("min-h-[48px] justify-center rounded-control border px-inset active:opacity-80", active ? "border-transparent" : "border-border")}
            style={active ? { backgroundColor: c.primaryContainer } : undefined}
          >
            <Text className="text-sm font-medium" style={{ color: active ? c.primaryContainerForeground : c.foreground }}>
              {poolLabel(pool)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
