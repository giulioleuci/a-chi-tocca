import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";

import { Row } from "@/components/app/List";
import { LogRow } from "@/components/app/LogRow";
import { PoolPicker } from "@/components/app/PoolPicker";
import { Token } from "@/components/app/Token";
import { EmptyState, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { plural, useTabBottomPadding } from "@/lib/chrome";
import { formatDaysAgo } from "@/lib/dates";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { cycleDetail, cycleStatus, cycleTitle, logItems, type LogItem } from "@/lib/log";
import { currentPoolKey, listPools, poolCycles, poolHistory, poolView, waitingRows } from "@/lib/selectors";
import { clearJustifications, selectPool, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";
import { useUndoable } from "@/lib/undo";

type Mode = "log" | "students" | "cycles" | "waiting";

/** A row that opens something: a student's counters or a round. */
interface LinkItem {
  type: "link";
  id: string;
  title: string;
  detail?: string;
  value: string;
  number?: number;
  first: boolean;
  last: boolean;
  onPress: () => void;
}

type Item = LogItem | LinkItem;

export default function HistoryScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const bottom = useTabBottomPadding();
  const undoable = useUndoable();
  const [mode, setMode] = useState<Mode>("log");
  const now = Date.now();
  const pools = useMemo(() => listPools(state), [state]);
  const key = currentPoolKey(state, pools);
  const view = key ? poolView(state, key, now) : null;

  if (!key || !view) {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
        <EmptyState title={t("history.empty")} description={t("draw.noClassesHint")} systemImage="clock" />
      </View>
    );
  }

  const edges = (i: number, length: number) => ({ first: i === 0, last: i === length - 1 });
  const builders: Record<Mode, () => Item[]> = {
    log: () => logItems(state, key, poolHistory(state, key), now),
    students: () =>
      view.rows.map((row, i) => {
        const a = row.status.absences;
        return {
          type: "link",
          id: row.student.id,
          title: row.student.name,
          detail: a > 0 ? t(plural(a, "history.absences_one", "history.absences_other"), { n: a }) : undefined,
          value: t(plural(row.status.totalCalls, "history.calls_one", "history.calls_other"), { n: row.status.totalCalls }),
          number: row.number,
          ...edges(i, view.rows.length),
          onPress: () => router.push({ pathname: "/studente", params: { pool: key, id: row.student.id } }),
        };
      }),
    waiting: () => {
      const rows = waitingRows(state, view);
      return rows.map(({ row, totalCalls, days }, i) => ({
        type: "link",
        id: row.student.id,
        title: row.student.name,
        detail: totalCalls > 0 ? t(plural(totalCalls, "history.calls_one", "history.calls_other"), { n: totalCalls }) : undefined,
        value: days === null ? t("history.neverCalled") : formatDaysAgo(days),
        number: row.number,
        ...edges(i, rows.length),
        onPress: () => router.push({ pathname: "/studente", params: { pool: key, id: row.student.id } }),
      }));
    },
    cycles: () => {
      const cycles = poolCycles(state, key, now);
      return cycles.map((cycle, i) => ({
        type: "link",
        id: `cycle_${cycle.cycleNumber}`,
        title: cycleTitle(cycle),
        detail: cycleDetail(cycle),
        value: cycleStatus(cycle),
        ...edges(i, cycles.length),
        onPress: () => router.push({ pathname: "/storico/giro", params: { pool: key, n: String(cycle.cycleNumber) } }),
      }));
    },
  };
  const items = builders[mode]();
  const hasJustifications = poolHistory(state, key).some((r) => r.status === "JUSTIFIED");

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
                { label: t("history.cycles"), value: "cycles" },
                { label: t("history.waiting"), value: "waiting" },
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
        mode === "cycles" ? (
          <View style={{ ...readable, paddingHorizontal: space.margin, marginTop: space.margin }}>
            <Button variant="tinted" onPress={() => router.push({ pathname: "/giro-form", params: { pool: key } })}>
              {t("cycles.new")}
            </Button>
          </View>
        ) : mode === "log" && items.length > 0 ? (
          <View style={{ ...readable, paddingHorizontal: space.margin, marginTop: space.group }}>
            {hasJustifications ? (
              <Row
                last={false}
                title={t("history.clearJustifications")}
                onPress={() => undoable(() => clearJustifications(key), () => t("toast.justificationsCleared"))}
              />
            ) : null}
            <Row
              destructive
              first={!hasJustifications}
              title={t("history.clear")}
              onPress={() => router.push({ pathname: "/conferma", params: { action: "clearHistory", pool: key } })}
            />
          </View>
        ) : undefined
      }
      renderItem={({ item }) =>
        item.type === "link" ? (
          <View className={item.first ? "mt-margin" : undefined} style={{ ...readable, paddingHorizontal: space.margin }}>
            <Row
              title={item.title}
              detail={item.detail}
              value={item.value}
              leading={item.number !== undefined ? <Token number={item.number} /> : undefined}
              chevron
              first={item.first}
              last={item.last}
              onPress={item.onPress}
            />
          </View>
        ) : (
          <LogRow item={item} />
        )
      }
    />
  );
}
