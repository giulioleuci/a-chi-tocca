import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BoardHeader } from "@/components/app/BoardHeader";
import { GroupingSwitch } from "@/components/app/GroupingSwitch";
import { Row, SectionTitle } from "@/components/app/List";
import { EmptyState } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useEdgeBottomPadding } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { cycleTitle } from "@/lib/log";
import { listPools, poolLabel, poolView } from "@/lib/selectors";
import { selectPool, useAppState } from "@/lib/store";
import { space, useThemeColors } from "@/lib/theme";

/** Home: the teacher's lists. Opening one leads to its draw screen. */
export default function HomeScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const bottom = useEdgeBottomPadding();
  const focused = useIsFocused();

  const lists = useMemo(() => {
    const now = Date.now();
    return listPools(state).map((pool) => ({ pool, view: poolView(state, pool.key, now) }));
  }, [state]);

  function open(key: string) {
    selectPool(key);
    router.push("/estrai");
  }

  const board = (
    <View style={{ backgroundColor: c.board, paddingTop: insets.top + space.item, paddingBottom: space.margin }}>
      {focused ? <StatusBar style="light" /> : null}
      <BoardHeader
        title={t("draw.prompt")}
        handwritten
        trailing={{ icon: "gearshape", label: t("settings.title"), onPress: () => router.push("/impostazioni") }}
      />
    </View>
  );

  if (lists.length === 0) {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
        {board}
        <EmptyState
          title={t("draw.noClasses")}
          description={t("draw.noClassesHint")}
          systemImage="person.3"
          action={{ label: t("draw.addClass"), onPress: () => router.push("/classe-form") }}
        />
      </View>
    );
  }

  const inset = { ...readable, paddingHorizontal: space.margin } as const;

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: bottom }}
      data={lists}
      keyExtractor={(item) => item.pool.key}
      ListHeaderComponent={
        <View>
          {board}
          <View style={{ ...inset, paddingTop: space.margin }}>
            <SectionTitle>{t("home.lists")}</SectionTitle>
          </View>
        </View>
      }
      renderItem={({ item, index }) => (
        <View style={inset}>
          <Row
            first={index === 0}
            last={index === lists.length - 1}
            title={poolLabel(item.pool)}
            detail={
              item.view
                ? t("home.listDetail", { cycle: cycleTitle(item.view.cycle), done: item.view.done, total: item.view.total })
                : undefined
            }
            chevron
            onPress={() => open(item.pool.key)}
          />
        </View>
      )}
      ListFooterComponent={
        <View style={inset}>
          <View className="mt-group">
            <SectionTitle>{t("draw.lists")}</SectionTitle>
            <GroupingSwitch />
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
      }
    />
  );
}
