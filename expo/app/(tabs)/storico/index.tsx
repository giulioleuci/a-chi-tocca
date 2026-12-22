import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import { Row, SectionTitle } from "@/components/app/List";
import { PoolPicker } from "@/components/app/PoolPicker";
import { Token } from "@/components/app/Token";
import { EmptyState, SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { plural, useTabBottomPadding } from "@/lib/chrome";
import { formatDay, formatTime } from "@/lib/dates";
import { dayIndex } from "@/lib/domain/extraction";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { listPools, poolHistory, poolView, registerNumbers } from "@/lib/selectors";
import { selectPool, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

type Mode = "log" | "students";

type Item =
  | { type: "day"; id: string; label: string }
  | { type: "record"; id: string; title: string; detail: string; value: string; number: number | null; first: boolean; last: boolean; struck: boolean }
  | { type: "student"; id: string; studentId: string; title: string; detail?: string; value: string; number: number; first: boolean; last: boolean };

export default function HistoryScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const bottom = useTabBottomPadding();
  const [mode, setMode] = useState<Mode>("log");
  const now = Date.now();
  const pools = useMemo(() => listPools(state), [state]);
  const key = pools.find((p) => p.key === state.settings.lastPoolKey)?.key ?? pools[0]?.key ?? null;
  const view = key ? poolView(state, key, now) : null;

  const items: Item[] = [];
  if (key && view && mode === "log") {
    const names = new Map(state.students.map((s) => [s.id, s]));
    const numbers = registerNumbers(state, view.info.classId);
    const records = poolHistory(state, key).sort((a, b) => b.timestamp - a.timestamp);
    records.forEach((r, i) => {
      const day = dayIndex(r.timestamp);
      const startsDay = i === 0 || dayIndex(records[i - 1].timestamp) !== day;
      const endsDay = i === records.length - 1 || dayIndex(records[i + 1].timestamp) !== day;
      if (startsDay) items.push({ type: "day", id: `day_${day}`, label: formatDay(r.timestamp, now) });
      const student = names.get(r.studentId);
      items.push({
        type: "record",
        id: r.id,
        title: student?.name ?? t("history.deletedStudent"),
        detail: `${formatTime(r.timestamp)} · ${t("draw.cycle", { n: r.cycleNumber })}`,
        value: t(`history.status.${r.status}`),
        number: numbers.get(r.studentId) ?? null,
        first: startsDay,
        last: endsDay,
        struck: r.status !== "CONFIRMED",
      });
    });
  } else if (view) {
    view.rows.forEach((row, i) => {
      const a = row.status.absences;
      items.push({
        type: "student",
        id: row.student.id,
        studentId: row.student.id,
        title: row.student.name,
        detail: a > 0 ? t(plural(a, "history.absences_one", "history.absences_other"), { n: a }) : undefined,
        value: t(plural(row.status.totalCalls, "history.calls_one", "history.calls_other"), { n: row.status.totalCalls }),
        number: row.number,
        first: i === 0,
        last: i === view.rows.length - 1,
      });
    });
  }

  if (pools.length === 0) {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
        <EmptyState title={t("history.empty")} description={t("draw.noClassesHint")} systemImage="clock" />
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ paddingTop: space.item, paddingBottom: bottom }}
      ListHeaderComponent={
        <View className="gap-inset">
          <PoolPicker pools={pools} selected={key} onSelect={selectPool} />
          <View style={{ ...readable, paddingHorizontal: space.margin }}>
            <SegmentedControl<Mode>
              options={[
                { label: t("history.log"), value: "log" },
                { label: t("history.students"), value: "students" },
              ]}
              value={mode}
              onChange={setMode}
            />
          </View>
        </View>
      }
      ListEmptyComponent={
        <View className="px-margin pt-pause">
          <Text className="text-center text-[17px] font-semibold text-foreground">{t("history.empty")}</Text>
          <Text className="mt-inline text-center text-[15px] text-muted-foreground">{t("history.emptyHint")}</Text>
        </View>
      }
      ListFooterComponent={
        key && view && (mode === "students" || items.length > 0) ? (
          <View style={{ ...readable, paddingHorizontal: space.margin, marginTop: space.group }}>
            <Row
              first
              last={false}
              title={t("draw.newCycle")}
              value={t("draw.cycle", { n: view.cycle.cycleNumber })}
              chevron
              onPress={() => router.push({ pathname: "/conferma", params: { action: "newCycle", pool: key } })}
            />
            <Row
              first={false}
              last
              destructive
              title={t("history.clear")}
              onPress={() => router.push({ pathname: "/conferma", params: { action: "clearHistory", pool: key } })}
            />
          </View>
        ) : undefined
      }
      renderItem={({ item }) => (
        <View style={{ ...readable, paddingHorizontal: space.margin }}>
          {item.type === "day" ? (
            <SectionTitle className="mt-margin">{item.label}</SectionTitle>
          ) : item.type === "record" ? (
            <Row
              title={item.title}
              detail={item.detail}
              value={item.value}
              struck={item.struck}
              leading={item.number !== null ? <Token number={item.number} tone={item.struck ? "quiet" : "default"} /> : undefined}
              first={item.first}
              last={item.last}
            />
          ) : (
            <View className={item.first ? "mt-margin" : undefined}>
              <Row
                title={item.title}
                detail={item.detail}
                value={item.value}
                leading={<Token number={item.number} />}
                chevron
                first={item.first}
                last={item.last}
                onPress={() => key && router.push({ pathname: "/studente", params: { pool: key, id: item.studentId } })}
              />
            </View>
          )}
        </View>
      )}
    />
  );
}
