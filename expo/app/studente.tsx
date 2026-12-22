import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";

import { Row } from "@/components/app/List";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Token } from "@/components/app/Token";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { formatDay, formatDayIndex } from "@/lib/dates";
import { canJustify } from "@/lib/domain/extraction";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { cycleTitle } from "@/lib/log";
import { poolLabel, poolView } from "@/lib/selectors";
import {
  isAbsentToday,
  isJustifiedToday,
  markCalled,
  markVolunteer,
  resetStudent,
  toggleAbsentToday,
  toggleExcluded,
  toggleJustifiedToday,
  unmarkCalled,
  useAppState,
} from "@/lib/store";
import { useUndoable } from "@/lib/undo";

/** One student in one list: where they stand in the round, and the corrections a teacher makes by hand. */
export default function StudentSheet() {
  const { pool, id } = useLocalSearchParams<{ pool: string; id: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const undoable = useUndoable();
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
  const justified = isJustifiedToday(state, pool, student.id, now);
  const justifications = view.rules.maxJustifications;
  const excluded = status.state === "excluded";
  const stateText =
    excluded
      ? t("student.state.excluded")
      : status.state === "eligible"
      ? t("student.state.eligible")
      : status.state === "completed"
        ? t("student.state.completed")
        : status.state === "absent"
          ? t("student.state.absent")
          : status.state === "justified"
            ? t("student.state.justified")
          : t("student.state.paused", { when: status.availableOn === null ? "" : formatDayIndex(status.availableOn, now) });

  const run = (action: () => void, message: TranslationKey) => {
    undoable(action, () => t(message, { name: student.name, cycle: cycleTitle(view.cycle) }));
    router.back();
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
        {justifications > 0 || status.justifications > 0 ? (
          <Row
            first={false}
            last={false}
            title={t("student.justifications")}
            value={t("student.callsValue", { n: status.justifications, max: justifications })}
          />
        ) : null}
        <Row
          first={false}
          last
          title={t("student.lastCall")}
          value={status.lastCalledAt === null ? t("student.never") : formatDay(status.lastCalledAt, now)}
        />
      </View>

      <View className="mt-stack gap-stack">
        {!excluded && status.callsInCycle < max ? (
          <Button onPress={() => run(() => markCalled(pool, student.id), "toast.marked")}>{t("student.mark")}</Button>
        ) : null}
        {!excluded && status.callsInCycle < max ? (
          <Button variant="tinted" onPress={() => run(() => markVolunteer(pool, student.id), "toast.volunteer")}>
            {t("student.volunteer")}
          </Button>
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
        {justified || canJustify(status, view.rules) ? (
          <Button
            variant="tinted"
            onPress={() => run(() => toggleJustifiedToday(pool, student.id), justified ? "toast.justifiedRemoved" : "toast.justified")}
          >
            {justified ? t("student.unjustify") : t("student.justify")}
          </Button>
        ) : null}
        <Button variant="tinted" onPress={() => run(() => toggleExcluded(pool, student.id), excluded ? "toast.included" : "toast.excluded")}>
          {excluded ? t("student.include") : t("student.exclude")}
        </Button>
      </View>
    </SheetScreen>
  );
}
