import { router, Stack, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LogRow } from "@/components/app/LogRow";
import { HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { formatDate } from "@/lib/dates";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { cycleDetail, cycleStatus, cycleTitle, logItems } from "@/lib/log";
import { listPools, poolCycles, poolHistory, poolLabel } from "@/lib/selectors";
import { closeCycle, deleteCycle, reopenCycle, selectCycle, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";
import { useUndoable } from "@/lib/undo";

/** One round of a list: its calls, and everything the teacher can do with it. */
export default function CycleScreen() {
  const { pool, n } = useLocalSearchParams<{ pool: string; n: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const undoable = useUndoable();
  const now = Date.now();
  const number = Number(n);
  const info = listPools(state).find((p) => p.key === pool);
  const cycle = info ? poolCycles(state, info.key, now).find((c) => c.cycleNumber === number) : undefined;

  if (!info || !cycle) {
    return (
      <View className="flex-1 bg-background p-margin">
        <Text className="text-muted-foreground">{t("cycles.notFound")}</Text>
      </View>
    );
  }

  const key = info.key;
  const name = cycleTitle(cycle);
  const records = poolHistory(state, key).filter((r) => r.cycleNumber === number);
  const names = new Map(state.students.map((s) => [s.id, s.name]));
  const excluded = cycle.excluded.flatMap((id) => names.get(id) ?? []).sort((a, b) => a.localeCompare(b, "it"));
  const status = cycle.closedAt !== null ? t("cycles.closedOn", { when: formatDate(cycle.closedAt) }) : cycleStatus(cycle);

  /** A change with Undo that leaves this screen. */
  const leave = (action: () => void, toast: "toast.cycleClosed" | "toast.cycleReopened" | "toast.cycleDeleted") => {
    undoable(action, () => t(toast, { name }));
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <HeaderActions
        actions={[
          {
            icon: "ellipsis.circle",
            label: t("common.more"),
            menu: [
              {
                label: t("cycles.rename"),
                icon: "pencil",
                onPress: () => router.push({ pathname: "/giro-form", params: { pool: key, n: String(number) } }),
              },
              {
                label: t("cycles.delete"),
                icon: "trash",
                destructive: true,
                onPress: () => leave(() => deleteCycle(key, number), "toast.cycleDeleted"),
              },
            ],
          },
        ]}
      />
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={logItems(state, key, records, now, false)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: space.margin, paddingBottom: space.margin + insets.bottom }}
        ListHeaderComponent={
          <View className="gap-stack" style={{ ...readable, paddingHorizontal: space.margin }}>
            <Text className="text-[15px] text-muted-foreground">{poolLabel(info)}</Text>
            <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
              {status}
            </Text>
            <Text className="text-[17px] text-foreground">{cycleDetail(cycle)}</Text>
            {excluded.length > 0 ? (
              <Text className="text-[15px] text-muted-foreground">{t("cycles.excluded", { names: excluded.join(", ") })}</Text>
            ) : null}
            <View className="mt-stack gap-stack">
              {!cycle.active ? (
                <Button className="min-h-[52px]" onPress={() => leave(() => reopenCycle(key, number), "toast.cycleReopened")}>
                  {t("cycles.reopen")}
                </Button>
              ) : null}
              {cycle.active && !cycle.current ? (
                <Button
                  className="min-h-[52px]"
                  onPress={() => {
                    selectCycle(key, number);
                    router.back();
                  }}
                >
                  {t("cycles.switch")}
                </Button>
              ) : null}
              {cycle.active ? (
                <Button variant="tinted" onPress={() => leave(() => closeCycle(key, number), "toast.cycleClosed")}>
                  {t("cycles.close")}
                </Button>
              ) : null}
            </View>
            <Text className="text-[15px] text-muted-foreground">
              {t(cycle.current ? "cycles.currentHint" : cycle.active ? "cycles.activeHint" : "cycles.closedHint")}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <Text className="px-margin pt-group text-center text-[15px] text-muted-foreground">{t("cycles.empty")}</Text>
        }
        renderItem={({ item }) => <LogRow item={item} />}
      />
    </>
  );
}
