import { router, Stack, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LogRow } from "@/components/app/LogRow";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { formatDate } from "@/lib/dates";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { cycleDetail, logItems } from "@/lib/log";
import { listPools, poolCycles, poolHistory, poolLabel } from "@/lib/selectors";
import { closeCycle, reopenCycle, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";
import { useUndoable } from "@/lib/undo";

/** One round of a list: its calls, and the button that closes it or reopens it. */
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
  const records = poolHistory(state, key).filter((r) => r.cycleNumber === number);
  const status = cycle.open
    ? t("cycles.open")
    : cycle.closedAt !== null
      ? t("cycles.closedOn", { when: formatDate(cycle.closedAt) })
      : t("cycles.closed");

  function onClose() {
    undoable(() => closeCycle(key), (next) => t("toast.cycleClosed", { n: number, next }));
    router.back();
  }

  function onReopen() {
    undoable(() => reopenCycle(key, number), () => t("toast.cycleReopened", { n: number }));
    router.back();
  }

  return (
    <>
      <Stack.Screen options={{ title: t("draw.cycle", { n: number }) }} />
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        data={logItems(state, info.classId, records, now, false)}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: space.margin, paddingBottom: space.margin + insets.bottom }}
        ListHeaderComponent={
          <View className="gap-stack" style={{ ...readable, paddingHorizontal: space.margin }}>
            <Text className="text-[15px] text-muted-foreground">{poolLabel(info)}</Text>
            <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
              {status}
            </Text>
            <Text className="text-[17px] text-foreground">{cycleDetail(cycle)}</Text>
            <Button className="mt-stack min-h-[52px]" variant={cycle.open ? "tinted" : "default"} onPress={cycle.open ? onClose : onReopen}>
              {t(cycle.open ? "cycles.close" : "cycles.reopen")}
            </Button>
            <Text className="text-[15px] text-muted-foreground">{t(cycle.open ? "cycles.closeHint" : "cycles.reopenHint")}</Text>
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
