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
      className="min-h-[44px] flex-row items-center gap-stack rounded-full bg-card py-1.5 pl-1.5 pr-4 active:bg-secondary"
    >
      <Token number={row.number} tone={done ? "quiet" : "default"} />
      <Text
        className={done ? "text-[15px] text-muted-foreground" : "text-[15px] text-foreground"}
        style={done ? { textDecorationLine: "line-through" } : undefined}
      >
        {row.student.name}
      </Text>
      {callsPerCycle > 1 ? (
        <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
          {`${row.status.callsInCycle}/${callsPerCycle}`}
        </Text>
      ) : null}
    </Pressable>
  );
}
