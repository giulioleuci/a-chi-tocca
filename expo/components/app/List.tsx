import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { symbolProps } from "@/lib/symbols";
import { hairline, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function SectionTitle({ children, className }: { children: string; className?: string }) {
  return (
    <Text accessibilityRole="header" className={cn("mb-stack ml-inset text-[13px] font-semibold text-muted-foreground", className)}>
      {children}
    </Text>
  );
}

/** A plain padded cell inside a group, for a control such as a stepper or a toggle. */
export function Cell({ children, first = true, last = true }: { children: ReactNode; first?: boolean; last?: boolean }) {
  const c = useThemeColors();
  return (
    <View className={cn("bg-card px-inset", first && "rounded-t-card", last && "rounded-b-card")}>
      <View className="justify-center py-item" style={{ minHeight: 56, borderBottomWidth: last ? 0 : hairline, borderBottomColor: c.border }}>
        {children}
      </View>
    </View>
  );
}

interface RowProps {
  title: string;
  detail?: string;
  value?: string;
  leading?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  chevron?: boolean;
  struck?: boolean;
  first?: boolean;
  last?: boolean;
  accessibilityLabel?: string;
}

/** One row of an inset list. `first` and `last` round the group's corners. */
export function Row({ title, detail, value, leading, onPress, destructive, chevron, struck, first = true, last = true, accessibilityLabel }: RowProps) {
  const c = useThemeColors();
  const body = (
    <View className="flex-row items-center gap-item py-item" style={{ minHeight: 56, borderBottomWidth: last ? 0 : hairline, borderBottomColor: c.border }}>
      {leading}
      <View className="flex-1">
        <Text
          className={cn("text-[17px]", destructive ? "text-destructive" : "text-foreground", struck && "text-muted-foreground")}
          style={struck ? { textDecorationLine: "line-through" } : undefined}
        >
          {title}
        </Text>
        {detail ? <Text className="text-[15px] text-muted-foreground">{detail}</Text> : null}
      </View>
      {value ? <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>{value}</Text> : null}
      {chevron ? <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={c.mutedForeground} /> : null}
    </View>
  );
  const shape = cn("bg-card px-inset", first && "rounded-t-card", last && "rounded-b-card");
  if (!onPress) return <View className={shape}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} className={cn(shape, "active:bg-secondary")}>
      {body}
    </Pressable>
  );
}
