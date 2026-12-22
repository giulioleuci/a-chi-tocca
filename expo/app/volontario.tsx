import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { SheetScreen } from "@/components/app/SheetScreen";
import { StudentChip } from "@/components/app/StudentChip";
import { Text } from "@/components/ui/Text";
import { impact } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { poolView, type PoolRow } from "@/lib/selectors";
import { markVolunteer, useAppState } from "@/lib/store";
import { useUndoable } from "@/lib/undo";

/** Picks the student who offered to be called: the call is counted in the round in use, without a draw. */
export default function VolunteerSheet() {
  const { pool } = useLocalSearchParams<{ pool: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const undoable = useUndoable();
  const view = pool ? poolView(state, pool, Date.now()) : null;
  // Whoever still has a call to take in this round and is in class today, paused students included.
  const rows = (view?.rows ?? []).filter((r) => r.status.state === "eligible" || r.status.state === "cooldown" || r.status.state === "consecutive");

  function onPick(row: PoolRow) {
    if (!pool) return;
    undoable(() => markVolunteer(pool, row.student.id), () => t("toast.volunteer", { name: row.student.name }));
    impact();
    router.back();
  }

  return (
    <SheetScreen>
      {rows.length === 0 ? (
        <Text className="text-[17px] text-muted-foreground">{t("volunteer.empty")}</Text>
      ) : (
        <>
          <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
            {t("volunteer.prompt")}
          </Text>
          <View className="flex-row flex-wrap gap-stack">
            {rows.map((row) => (
              <StudentChip key={row.student.id} row={row} callsPerCycle={view?.rules.callsPerCycle} onPress={() => onPick(row)} />
            ))}
          </View>
        </>
      )}
    </SheetScreen>
  );
}
