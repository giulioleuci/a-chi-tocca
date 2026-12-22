import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Cell } from "@/components/app/List";
import { Token } from "@/components/app/Token";
import { SegmentedControl, Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { plural, useEdgeBottomPadding } from "@/lib/chrome";
import { makeGroups, moveStudent, swapStudents, type GroupingBy } from "@/lib/domain/groups";
import { impact, tick } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { absentToday, poolLabel, poolView } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { space } from "@/lib/theme";
import { useToastClearance } from "@/lib/toast-clearance";
import { cn } from "@/lib/utils";

/**
 * Random groups from one list, for pair or team work. Students marked absent today are left out.
 * The teacher can then rearrange them by hand: tap a student, then another to swap them or a group to move them there.
 */
export default function GroupsScreen() {
  const { pool } = useLocalSearchParams<{ pool: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const bottom = useEdgeBottomPadding();
  const toast = useToast();
  const [by, setBy] = useState<GroupingBy>("size");
  const [size, setSize] = useState(3);
  const [count, setCount] = useState(4);
  const now = Date.now();
  const view = pool ? poolView(state, pool, now) : null;

  const absent = pool ? absentToday(state, pool, now) : new Set<string>();
  const present = (view?.rows ?? []).filter((r) => !absent.has(r.student.id));
  const left = (view?.rows.length ?? 0) - present.length;
  const ids = present.map((r) => r.student.id).join("|");
  const n = by === "size" ? size : count;
  // The toast sits above the Rimescola button, so it can be tapped again straight away (80 tab bar, 20 gap, 52 button).
  useToastClearance(present.length > 1 ? 152 : 0);
  // Drawn again only when the list or the size changes, not when the screen redraws.
  const drawn = useMemo(() => makeGroups(ids ? ids.split("|") : [], by, n), [ids, by, n]);
  // Reshuffles and changes made by hand sit over that draw, so Undo can bring the earlier groups back.
  const [edit, setEdit] = useState<{ base: string[][]; groups: string[][] } | null>(null);
  const groups = edit?.base === drawn ? edit.groups : drawn;
  const [picked, setPicked] = useState<string | null>(null);
  const from = picked === null ? -1 : groups.findIndex((g) => g.includes(picked));
  const selected = from >= 0 ? picked : null;

  const arrange = (next: string[][]) => {
    impact();
    setEdit({ base: drawn, groups: next });
    setPicked(null);
  };
  const onShuffle = () => {
    const before = edit;
    arrange(makeGroups(ids.split("|"), by, n));
    toast.show({ message: t("toast.shuffled"), action: { label: t("common.undo"), onPress: () => setEdit(before) } });
  };
  const onStudent = (id: string, group: number) => {
    if (selected === null || group === from) {
      tick();
      setPicked(id === selected ? null : id);
    } else {
      arrange(swapStudents(groups, selected, id));
    }
  };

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
            <Text className="text-sm text-muted-foreground">{poolLabel(view.info)}</Text>
            <SegmentedControl<GroupingBy>
              options={[
                { label: t("groups.bySize"), value: "size" },
                { label: t("groups.byCount"), value: "count" },
              ]}
              value={by}
              onChange={(value) => {
                setPicked(null);
                setBy(value);
              }}
            />
            <Cell>
              {by === "size" ? (
                <Stepper label={t("groups.maxSize")} value={Math.min(size, Math.max(2, total))} min={2} max={Math.max(2, total)} onChange={setSize} />
              ) : (
                <Stepper label={t("groups.byCount")} value={Math.min(count, Math.max(1, total))} min={1} max={Math.max(1, total)} onChange={setCount} />
              )}
            </Cell>
            {left > 0 ? (
              <Text className="ml-inset text-sm text-muted-foreground">
                {t(plural(left, "groups.absentOut_one", "groups.absentOut_other"), { n: left })}
              </Text>
            ) : null}
            {total > 1 ? (
              <Text className="ml-inset text-sm text-muted-foreground">
                {selected ? t("groups.moveHintPicked", { name: rows.get(selected)?.student.name ?? "" }) : t("groups.moveHint")}
              </Text>
            ) : null}
          </View>
        }
        ListFooterComponent={
          selected && groups[from].length > 1 ? (
            <Button variant="ghost" onPress={() => arrange(moveStudent(groups, selected, groups.length))}>
              {t("groups.newGroup")}
            </Button>
          ) : undefined
        }
        ListEmptyComponent={<Text className="pt-group text-center text-sm text-muted-foreground">{t("groups.empty")}</Text>}
        renderItem={({ item, index }) => (
          <View className="rounded-card bg-card p-stack">
            <Text accessibilityRole="header" className="px-stack pb-inline pt-stack text-xs font-semibold text-muted-foreground">
              {t("groups.group", { n: index + 1 })}
            </Text>
            {item.map((id) => {
              const row = rows.get(id);
              return row ? (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={t("groups.studentLabel", { name: row.student.name, n: index + 1 })}
                  aria-selected={id === selected}
                  onPress={() => onStudent(id, index)}
                  className={cn(
                    "min-h-[48px] flex-row items-center gap-item rounded-control px-stack active:bg-secondary",
                    id === selected && "bg-primary/15 active:bg-primary/20",
                  )}
                >
                  <Token number={row.number} size={28} />
                  <Text className={cn("flex-1 text-base text-foreground", id === selected && "font-semibold")}>{row.student.name}</Text>
                </Pressable>
              ) : null;
            })}
            {selected && index !== from ? (
              <Button variant="tinted" className="mt-stack" onPress={() => arrange(moveStudent(groups, selected, index))}>
                {t("groups.moveHere")}
              </Button>
            ) : null}
          </View>
        )}
      />
      {total > 1 ? (
        <View style={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: bottom }}>
          <Button
            onPress={onShuffle}
          >
            {t("groups.shuffle")}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
