import { router } from "expo-router";
import { useMemo } from "react";
import { FlatList, View } from "react-native";

import { Row, SectionTitle } from "@/components/app/List";
import { EmptyState, HeaderActions } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useEdgeBottomPadding } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { cycleTitle } from "@/lib/log";
import { listPools, poolLabel, poolView } from "@/lib/selectors";
import { selectPool, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

/** Home: the teacher's lists. Opening one leads to its draw screen. */
export default function HomeScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const bottom = useEdgeBottomPadding();

  const lists = useMemo(() => {
    const now = Date.now();
    return listPools(state).map((pool) => ({ pool, view: poolView(state, pool.key, now) }));
  }, [state]);

  function open(key: string) {
    selectPool(key);
    router.push("/estrai");
  }

  const header = (
    <HeaderActions actions={[{ icon: "gearshape", label: t("settings.title"), onPress: () => router.push("/impostazioni") }]} />
  );

  if (lists.length === 0) {
    return (
      <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
        {header}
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
    <>
      {header}
      <FlatList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingTop: space.item, paddingBottom: bottom }}
        data={lists}
        keyExtractor={(item) => item.pool.key}
        ListHeaderComponent={
          <View style={inset}>
            <SectionTitle>{t("home.lists")}</SectionTitle>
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
          state.settings.sample ? (
            <View className="mt-group gap-stack" style={inset}>
              <Text className="text-center text-sm text-muted-foreground">{t("draw.sampleNote")}</Text>
              <Button variant="ghost" onPress={() => router.push({ pathname: "/conferma", params: { action: "clearSample" } })}>
                {t("draw.sampleClear")}
              </Button>
            </View>
          ) : undefined
        }
      />
    </>
  );
}
