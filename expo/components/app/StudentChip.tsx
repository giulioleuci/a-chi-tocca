import { Pressable } from "react-native";

import { Text } from "@/components/ui/Text";
import { useTranslation } from "@/lib/i18n";
import type { PoolRow } from "@/lib/selectors";

import { Token } from "./Token";

interface StudentChipProps {
  row: PoolRow;
  /** The student's round is done: the name is struck through. */
  done?: boolean;
  /** Above one, the chip also says how many of the round's calls the student has had. */
  callsPerCycle?: number;
  onPress: () => void;
}

/** A student as a register token and a name, to tap. */
export function StudentChip({ row, done, callsPerCycle = 1, onPress }: StudentChipProps) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("draw.studentLabel", { name: row.student.name, number: row.number })}
      onPress={onPress}
      className="min-h-[48px] flex-row items-center gap-stack rounded-control border border-border py-1.5 pl-2 pr-4 active:bg-secondary"
    >
      <Token number={row.number} tone={done ? "quiet" : "default"} />
      <Text
        className={done ? "text-sm text-muted-foreground" : "text-sm text-foreground"}
        style={done ? { textDecorationLine: "line-through" } : undefined}
      >
        {row.student.name}
      </Text>
      {callsPerCycle > 1 ? (
        <Text className="text-xs text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {`${row.status.callsInCycle}/${callsPerCycle}`}
        </Text>
      ) : null}
    </Pressable>
  );
}
