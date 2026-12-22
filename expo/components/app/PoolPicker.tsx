import { Pressable, ScrollView, Text } from "react-native";

import { tick } from "@/lib/haptics";
import { poolLabel, type PoolInfo } from "@/lib/selectors";
import { space, useThemeColors } from "@/lib/theme";

interface PoolPickerProps {
  pools: PoolInfo[];
  selected: string | null;
  onSelect: (key: string) => void;
  /** On the blackboard the chips are chalk; elsewhere they take the app's surface. */
  onBoard?: boolean;
}

/** The teacher's lists, side by side: the row runs off the edge and scrolls. */
export function PoolPicker({ pools, selected, onSelect, onBoard }: PoolPickerProps) {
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
        const fill = onBoard ? (active ? c.chalk : c.boardButton) : active ? c.primary : c.secondary;
        const ink = onBoard ? (active ? c.board : c.chalk) : active ? c.primaryForeground : c.foreground;
        return (
          <Pressable
            key={pool.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) tick();
              onSelect(pool.key);
            }}
            className="active:opacity-80"
            style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: "center", backgroundColor: fill }}
          >
            <Text style={{ fontSize: 15, fontWeight: active ? "700" : "500", color: ink }}>{poolLabel(pool)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
