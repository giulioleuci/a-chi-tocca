import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { Row } from "@/components/app/List";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Token } from "@/components/app/Token";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { formatDay, formatDayIndex } from "@/lib/dates";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { poolLabel, poolView } from "@/lib/selectors";
import { isAbsentToday, markCalled, resetStudent, restore, snapshot, toggleAbsentToday, unmarkCalled, useAppState } from "@/lib/store";

/** One student in one list: where they stand in the round, and the corrections a teacher makes by hand. */
export default function StudentSheet() {
  const { pool, id } = useLocalSearchParams<{ pool: string; id: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const now = Date.now();
  const view = pool ? poolView(state, pool, now) : null;
  const row = view?.rows.find((r) => r.student.id === id);

  if (!view || !row || !pool) {
    return (
      <SheetScreen>
        <Text className="text-muted-foreground">{t("student.notFound")}</Text>
      </SheetScreen>
    );
  }

  const { status, student } = row;
  const max = view.rules.callsPerCycle;
  const absent = isAbsentToday(state, pool, student.id, now);
  const stateText =
    status.state === "eligible"
      ? t("student.state.eligible")
      : status.state === "completed"
        ? t("student.state.completed")
        : status.state === "absent"
          ? t("student.state.absent")
          : t("student.state.paused", { when: status.availableOn === null ? "" : formatDayIndex(status.availableOn, now) });

  const run = (action: () => void, message: TranslationKey) => {
    const previous = snapshot();
    action();
    router.back();
    toast.show({ message: t(message, { name: student.name }), action: { label: t("common.undo"), onPress: () => restore(previous) } });
  };

  return (
    <SheetScreen>
      <View className="flex-row items-center gap-item">
        <Token number={row.number} size={44} />
        <View className="flex-1">
          <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
            {student.name}
          </Text>
          <Text className="text-[15px] text-muted-foreground">{poolLabel(view.info)}</Text>
        </View>
      </View>

      <View className="mt-stack">
        <Row first last={false} title={t("student.state")} value={stateText} />
        <Row first={false} last={false} title={t("student.callsInCycle")} value={t("student.callsValue", { n: status.callsInCycle, max })} />
        <Row first={false} last={false} title={t("student.totalCalls")} value={String(status.totalCalls)} />
        <Row first={false} last={false} title={t("student.absences")} value={String(status.absences)} />
        <Row
          first={false}
          last
          title={t("student.lastCall")}
          value={status.lastCalledAt === null ? t("student.never") : formatDay(status.lastCalledAt, now)}
        />
      </View>

      <View className="mt-stack gap-stack">
        {status.callsInCycle < max ? (
          <Button onPress={() => run(() => markCalled(pool, student.id), "toast.marked")}>{t("student.mark")}</Button>
        ) : null}
        {status.callsInCycle > 0 ? (
          <Button variant="tinted" onPress={() => run(() => unmarkCalled(pool, student.id), "toast.unmarked")}>
            {t("student.unmark")}
          </Button>
        ) : null}
        {status.callsInCycle > 0 || status.state === "cooldown" || status.state === "consecutive" ? (
          <Button variant="tinted" onPress={() => run(() => resetStudent(pool, student.id), "toast.reset")}>
            {t("student.reset")}
          </Button>
        ) : null}
        <Button
          variant="tinted"
          onPress={() => run(() => toggleAbsentToday(pool, student.id), absent ? "toast.absentRemoved" : "toast.absent")}
        >
          {absent ? t("student.unmarkAbsent") : t("student.markAbsent")}
        </Button>
      </View>
    </SheetScreen>
  );
}
