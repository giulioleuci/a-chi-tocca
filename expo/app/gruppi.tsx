import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cell } from "@/components/app/List";
import { Token } from "@/components/app/Token";
import { SegmentedControl, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { plural } from "@/lib/chrome";
import { makeGroups, type GroupingBy } from "@/lib/domain/groups";
import { impact } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { absentToday, poolLabel, poolView } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

/** Random groups from one list, for pair or team work. Students marked absent today are left out. */
export default function GroupsScreen() {
  const { pool } = useLocalSearchParams<{ pool: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [by, setBy] = useState<GroupingBy>("size");
  const [size, setSize] = useState(3);
  const [count, setCount] = useState(4);
  const [shuffles, setShuffles] = useState(0);
  const now = Date.now();
  const view = pool ? poolView(state, pool, now) : null;

  const absent = pool ? absentToday(state, pool, now) : new Set<string>();
  const present = (view?.rows ?? []).filter((r) => !absent.has(r.student.id));
  const left = (view?.rows.length ?? 0) - present.length;
  const ids = present.map((r) => r.student.id).join("|");
  const n = by === "size" ? size : count;
  // Drawn again only when the teacher asks or changes the size, not when the screen redraws.
  const groups = useMemo(() => makeGroups(ids ? ids.split("|") : [], by, n), [ids, by, n, shuffles]);

  if (!view) {
    return (
      <View className="flex-1 bg-background p-margin">
        <Text className="text-muted-foreground">{t("groups.notFound")}</Text>
      </View>
    );
  }

  const rows = new Map(present.map((r) => [r.student.id, r]));
  const total = present.length;

  return (
    <View className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        data={groups}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ ...readable, padding: space.margin, gap: space.item }}
        ListHeaderComponent={
          <View className="mb-stack gap-item">
            <Text className="text-[15px] text-muted-foreground">{poolLabel(view.info)}</Text>
            <SegmentedControl<GroupingBy>
              options={[
                { label: t("groups.bySize"), value: "size" },
                { label: t("groups.byCount"), value: "count" },
              ]}
              value={by}
              onChange={setBy}
            />
            <Cell>
              {by === "size" ? (
                <Stepper label={t("groups.bySize")} value={Math.min(size, Math.max(2, total))} min={2} max={Math.max(2, total)} onChange={setSize} />
              ) : (
                <Stepper label={t("groups.byCount")} value={Math.min(count, Math.max(1, total))} min={1} max={Math.max(1, total)} onChange={setCount} />
              )}
            </Cell>
            {left > 0 ? (
              <Text className="ml-inset text-[15px] text-muted-foreground">
                {t(plural(left, "groups.absentOut_one", "groups.absentOut_other"), { n: left })}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={<Text className="pt-group text-center text-[15px] text-muted-foreground">{t("groups.empty")}</Text>}
        renderItem={({ item, index }) => (
          <View className="gap-stack rounded-card bg-card p-inset">
            <Text accessibilityRole="header" className="text-[13px] font-semibold text-muted-foreground">
              {t("groups.group", { n: index + 1 })}
            </Text>
            {item.map((id) => {
              const row = rows.get(id);
              return row ? (
                <View key={id} className="flex-row items-center gap-item">
                  <Token number={row.number} size={28} />
                  <Text className="flex-1 text-[17px] text-foreground">{row.student.name}</Text>
                </View>
              ) : null;
            })}
          </View>
        )}
      />
      {total > 1 ? (
        <View style={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: insets.bottom + space.inset }}>
          <Button
            className="min-h-[52px]"
            onPress={() => {
              impact();
              setShuffles((x) => x + 1);
            }}
          >
            {t("groups.shuffle")}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
