import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Board } from "@/components/app/Board";
import { Cell, Row, SectionTitle } from "@/components/app/List";
import { PoolPicker } from "@/components/app/PoolPicker";
import { Token } from "@/components/app/Token";
import { EmptyState, SegmentedControl, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { useEdgeBottomPadding } from "@/lib/chrome";
import type { DrawResult } from "@/lib/domain/extraction";
import type { GroupingMode } from "@/lib/domain/types";
import { impact, success, tick } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { useReduceMotion } from "@/lib/motion";
import { listPools, poolView, type PoolRow } from "@/lib/selectors";
import {
  absentStaged,
  cancelStaging,
  draw,
  replaceStaged,
  restore,
  saveAllStaged,
  saveStaged,
  selectPool,
  setBatchSize,
  setGroupingMode,
  snapshot,
  useAppState,
} from "@/lib/store";
import { space } from "@/lib/theme";

export default function DrawScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const bottom = useEdgeBottomPadding();
  const reduceMotion = useReduceMotion();
  const [rolling, setRolling] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const now = Date.now();
  const pools = useMemo(() => listPools(state), [state]);
  const key = pools.find((p) => p.key === state.settings.lastPoolKey)?.key ?? pools[0]?.key ?? null;
  const view = key ? poolView(state, key, now) : null;
  const staging = state.staging && state.staging.poolKey === key ? state.staging : null;
  const staged = (staging?.slots ?? []).flatMap((slot) => {
    const row = view?.rows.find((r) => r.student.id === slot.studentId);
    return row ? [{ row, fallback: slot.fallback }] : [];
  });
  const total = view?.rows.length ?? 0;
  const count = Math.max(1, Math.min(state.settings.batchSize, Math.max(1, total)));

  const undo = (previous: ReturnType<typeof snapshot>) => ({ label: t("common.undo"), onPress: () => restore(previous) });

  function announce(result: DrawResult) {
    const w = result.warnings;
    if (w.includes("EMPTY_POOL")) toast.show({ message: t("warn.empty") });
    else if (result.picked.length === 0) toast.show({ message: t("warn.nobody") });
    else if (w.includes("COOLDOWN_FALLBACK")) toast.show({ message: t("warn.fallback") });
    else if (w.includes("NEW_CYCLE")) toast.show({ message: t("warn.newCycle", { n: result.cycle.cycleNumber }) });
    else if (w.includes("CYCLE_EXPIRED")) toast.show({ message: t("warn.expired", { n: result.cycle.cycleNumber }) });
    else if (w.includes("NOT_ENOUGH")) toast.show({ message: t("warn.notEnough", { n: result.picked.length }) });
  }

  function finishDraw(poolKey: string, n: number) {
    const result = draw(poolKey, n);
    if (result.picked.length > 0) success();
    announce(result);
  }

  function onDraw() {
    if (!key || !view || rolling !== null) return;
    const names = view.rows.map((r) => r.student.name);
    if (reduceMotion || names.length < 2) {
      finishDraw(key, count);
      return;
    }
    let step = 0;
    setRolling(names[Math.floor(Math.random() * names.length)]);
    timer.current = setInterval(() => {
      step += 1;
      if (step >= 9) {
        if (timer.current) clearInterval(timer.current);
        timer.current = null;
        setRolling(null);
        finishDraw(key, count);
        return;
      }
      tick();
      setRolling(names[Math.floor(Math.random() * names.length)]);
    }, 80);
  }

  function onSave(row: PoolRow) {
    const previous = snapshot();
    saveStaged(row.student.id);
    impact();
    toast.show({ message: t("toast.saved", { name: row.student.name }), action: undo(previous) });
  }

  function onAbsent(row: PoolRow) {
    const previous = snapshot();
    absentStaged(row.student.id);
    toast.show({ message: t("toast.absent", { name: row.student.name }), action: undo(previous) });
  }

  function onReplace(row: PoolRow) {
    if (replaceStaged(row.student.id)) impact();
    else toast.show({ message: t("warn.noReplacement") });
  }

  function onSaveAll() {
    const previous = snapshot();
    const n = staged.length;
    saveAllStaged();
    success();
    toast.show({ message: t("toast.savedAll", { n }), action: undo(previous) });
  }

  if (pools.length === 0) {
    return (
      <View className="flex-1 bg-background" style={{ paddingTop: insets.top, paddingBottom: bottom }}>
        <EmptyState
          title={t("draw.noClasses")}
          description={t("draw.noClassesHint")}
          systemImage="person.3"
          action={{ label: t("draw.addClass"), onPress: () => router.push("/classe-form") }}
        />
      </View>
    );
  }

  const groups: { title: string; rows: PoolRow[]; done?: boolean }[] = view
    ? [
        { title: t("draw.toCall"), rows: view.rows.filter((r) => r.status.state === "eligible") },
        { title: t("draw.paused"), rows: view.rows.filter((r) => r.status.state === "cooldown" || r.status.state === "consecutive") },
        { title: t("draw.absentToday"), rows: view.rows.filter((r) => r.status.state === "absent") },
        { title: t("draw.called"), rows: view.rows.filter((r) => r.status.state === "completed"), done: true },
      ].filter((g) => g.rows.length > 0)
    : [];

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: bottom }}
    >
      <StatusBar style="light" />
      <Board
        picker={<PoolPicker pools={pools} selected={key} onSelect={selectPool} onBoard />}
        view={view}
        staged={staged}
        rolling={rolling}
        topInset={insets.top}
        onSave={onSave}
        onReplace={onReplace}
        onAbsent={onAbsent}
      />

      <View style={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.margin }}>
        {staged.length > 0 ? (
          <View className="gap-stack">
            {staged.length > 1 ? (
              <Button className="min-h-[52px]" onPress={onSaveAll}>
                {t("draw.saveAll")}
              </Button>
            ) : null}
            <Button variant="ghost" onPress={cancelStaging}>
              {t("draw.cancel")}
            </Button>
          </View>
        ) : total === 0 && view ? (
          <Button className="min-h-[52px]" onPress={() => router.push({ pathname: "/classi/[id]", params: { id: view.info.classId } })}>
            {t("draw.addStudents")}
          </Button>
        ) : (
          <View className="gap-item">
            <Cell>
              <Stepper label={t("draw.count")} value={count} min={1} max={Math.max(1, total)} onChange={setBatchSize} />
            </Cell>
            <Button className="min-h-[52px]" onPress={onDraw} disabled={rolling !== null}>
              {t("draw.action")}
            </Button>
          </View>
        )}

        {groups.map((group) => (
          <View key={group.title} className="mt-group">
            <SectionTitle className="ml-0">{`${group.title} · ${group.rows.length}`}</SectionTitle>
            <View className="flex-row flex-wrap gap-stack">
              {group.rows.map((row) => (
                <Pressable
                  key={row.student.id}
                  accessibilityRole="button"
                  accessibilityLabel={t("draw.studentLabel", { name: row.student.name, number: row.number })}
                  onPress={() => key && router.push({ pathname: "/studente", params: { pool: key, id: row.student.id } })}
                  className="min-h-[44px] flex-row items-center gap-stack rounded-full bg-card py-1.5 pl-1.5 pr-4 active:bg-secondary"
                >
                  <Token number={row.number} tone={group.done ? "quiet" : "default"} />
                  <Text
                    className={group.done ? "text-[15px] text-muted-foreground" : "text-[15px] text-foreground"}
                    style={group.done ? { textDecorationLine: "line-through" } : undefined}
                  >
                    {row.student.name}
                  </Text>
                  {view && view.rules.callsPerCycle > 1 ? (
                    <Text className="text-[13px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                      {`${row.status.callsInCycle}/${view.rules.callsPerCycle}`}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {view && key ? (
          <View className="mt-group">
            <Row
              first
              last={false}
              title={t("draw.newCycle")}
              chevron
              onPress={() => router.push({ pathname: "/conferma", params: { action: "newCycle", pool: key } })}
            />
            <Row first={false} last title={t("draw.listRules")} chevron onPress={() => router.push({ pathname: "/regole", params: { scope: key } })} />
          </View>
        ) : null}

        <View className="mt-group">
          <SectionTitle>{t("draw.lists")}</SectionTitle>
          <SegmentedControl<GroupingMode>
            options={[
              { label: t("grouping.classSubject"), value: "classSubject" },
              { label: t("grouping.classOnly"), value: "classOnly" },
            ]}
            value={state.settings.groupingMode}
            onChange={setGroupingMode}
          />
        </View>

        {state.settings.sample ? (
          <View className="mt-group flex-row items-center justify-between">
            <Text className="flex-1 text-[15px] text-muted-foreground">{t("draw.sampleNote")}</Text>
            <Button variant="ghost" onPress={() => router.push({ pathname: "/conferma", params: { action: "clearSample" } })}>
              {t("draw.sampleClear")}
            </Button>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}
