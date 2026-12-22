import { StyleSheet, View } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, Keyframe, LinearTransition, ReduceMotion } from "react-native-reanimated";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { formatDay } from "@/lib/dates";
import { useTranslation } from "@/lib/i18n";
import type { PoolRow, PoolView } from "@/lib/selectors";
import { radius, space, useThemeColors } from "@/lib/theme";

import { Token } from "./Token";

interface DrawPanelProps {
  view: PoolView | null;
  staged: { row: PoolRow; fallback: boolean }[];
  /** A name flickering by while the draw runs. */
  rolling: string | null;
  onSave: (row: PoolRow) => void;
  onReplace: (row: PoolRow) => void;
  onAbsent: (row: PoolRow) => void;
  /** Shown only for a student with a justification left. */
  onJustify: (row: PoolRow) => void;
  canJustify: (row: PoolRow) => boolean;
}

// A cover that shrinks off the drawn name from left to right, so the name seems to be written out.
const unveil = new Keyframe({
  0: { transform: [{ scaleX: 1 }] },
  100: { transform: [{ scaleX: 0 }], easing: Easing.out(Easing.cubic) },
}).duration(700);

/** The round's progress and who is up: drawn students wait here until they are saved. */
export function DrawPanel({ view, staged, rolling, onSave, onReplace, onAbsent, onJustify, canJustify }: DrawPanelProps) {
  const c = useThemeColors();
  const { t } = useTranslation();
  const now = Date.now();
  const total = view?.total ?? 0;
  const complete = total > 0 && view?.done === total;
  const onCard = { color: c.primaryContainerForeground };

  return (
    <View className="gap-item">
      {view ? (
        <View className="gap-stack">
          <Text className="text-sm text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {t("draw.progress", { done: view.done, total })}
          </Text>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-1 overflow-hidden rounded-full bg-secondary">
            {/* Inline style: an Animated.View loses its classes in Quick view, and the fill with them. */}
            <Animated.View
              layout={LinearTransition}
              style={{ height: 4, borderRadius: 2, backgroundColor: c.primary, width: `${total ? (view.done / total) * 100 : 0}%` }}
            />
          </View>
        </View>
      ) : null}

      {/* TalkBack reads out who was drawn. */}
      <View accessibilityLiveRegion="polite" className="gap-item">
        {rolling !== null ? (
          <View className="min-h-[120px] justify-center rounded-card p-inset" style={{ backgroundColor: c.primaryContainer }}>
            <Text accessibilityLabel={t("draw.drawing")} className="text-[32px] font-bold leading-[40px] opacity-60" style={onCard}>
              {rolling}
            </Text>
          </View>
        ) : staged.length > 0 ? (
          staged.map(({ row, fallback }) => (
            <Animated.View
              key={row.student.id}
              layout={LinearTransition.springify().dampingRatio(1).duration(400)}
              entering={FadeIn.duration(180).reduceMotion(ReduceMotion.Never)}
              exiting={FadeOut.duration(120)}
              // Inline style: an Animated.View loses its classes in Quick view.
              style={{ gap: space.item, borderRadius: radius.card, padding: space.inset, backgroundColor: c.primaryContainer }}
            >
              <View className="flex-row items-center gap-item">
                <Token number={row.number} tone="onContainer" size={40} />
                <Text className="flex-1 text-sm" style={onCard}>
                  {fallback
                    ? t("draw.fallback")
                    : row.status.lastCalledAt === null
                      ? t("draw.neverCalled")
                      : t("draw.lastCalled", { when: formatDay(row.status.lastCalledAt, now) })}
                </Text>
              </View>
              <View>
                <Text
                  accessibilityLabel={t("draw.studentLabel", { name: row.student.name, number: row.number })}
                  className="text-[32px] font-bold leading-[40px]"
                  style={onCard}
                >
                  {row.student.name}
                </Text>
                <Animated.View
                  pointerEvents="none"
                  entering={unveil}
                  style={[StyleSheet.absoluteFill, { backgroundColor: c.primaryContainer, transformOrigin: "right", transform: [{ scaleX: 0 }] }]}
                />
              </View>
              <Button onPress={() => onSave(row)}>{t("draw.saveOne")}</Button>
              <View className="flex-row gap-stack">
                <Button variant="tinted" className="flex-1 px-1" onPress={() => onReplace(row)}>
                  {t("draw.replace")}
                </Button>
                <Button variant="tinted" className="flex-1 px-1" onPress={() => onAbsent(row)}>
                  {t("draw.absent")}
                </Button>
                {canJustify(row) ? (
                  <Button variant="tinted" className="flex-1 px-1" onPress={() => onJustify(row)}>
                    {t("draw.justify")}
                  </Button>
                ) : null}
              </View>
            </Animated.View>
          ))
        ) : view && view.today.length > 0 ? (
          <View className="gap-stack rounded-card bg-card p-inset">
            <Text className="text-xs font-medium text-muted-foreground">{t("draw.today")}</Text>
            {view.today.map((row) => (
              <View key={row.student.id} className="flex-row items-center gap-item">
                <Token number={row.number} />
                <Text className="flex-1 text-[22px] leading-[28px]">{row.student.name}</Text>
              </View>
            ))}
          </View>
        ) : view && view.rows.length === 0 ? (
          <Text className="py-group text-center text-muted-foreground">{t("draw.emptyList")}</Text>
        ) : null}
        {complete && rolling === null && staged.length === 0 ? (
          <Text className="text-center font-medium text-primary">{t("draw.complete")}</Text>
        ) : null}
      </View>
    </View>
  );
}
