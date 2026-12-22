import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from "react-native-reanimated";

import { formatDay } from "@/lib/dates";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import type { PoolRow, PoolView } from "@/lib/selectors";
import { chalkFont, radius, space, useThemeColors } from "@/lib/theme";

import { Token } from "./Token";

interface BoardProps {
  /** The board's top line: the list's name and the way home. */
  picker: ReactNode;
  /** The list's active rounds, under the top line. */
  cycles: ReactNode;
  view: PoolView | null;
  staged: { row: PoolRow; fallback: boolean }[];
  /** A name flickering by while the draw runs. */
  rolling: string | null;
  topInset: number;
  onSave: (row: PoolRow) => void;
  onReplace: (row: PoolRow) => void;
  onAbsent: (row: PoolRow) => void;
  /** Shown only for a student with a justification left. */
  onJustify: (row: PoolRow) => void;
  canJustify: (row: PoolRow) => boolean;
}

/** The blackboard: today's names are chalked here, and drawn students wait on it until they are saved. */
export function Board({ picker, cycles, view, staged, rolling, topInset, onSave, onReplace, onAbsent, onJustify, canJustify }: BoardProps) {
  const c = useThemeColors();
  const { t } = useTranslation();
  const now = Date.now();
  const total = view?.total ?? 0;
  const chalk = { fontFamily: chalkFont, color: c.chalk } as const;

  return (
    <View style={{ backgroundColor: c.board, paddingTop: topInset + space.item, paddingBottom: space.margin }}>
      {picker}
      <View style={{ marginTop: space.item }}>{cycles}</View>
      <View style={{ ...readable, paddingHorizontal: space.margin, marginTop: space.inset }}>
        {view ? (
          <View>
            <Text style={{ fontSize: 15, color: c.chalkMuted, fontVariant: ["tabular-nums"] }}>
              {t("draw.progress", { done: view.done, total })}
            </Text>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ height: 4, borderRadius: 2, backgroundColor: c.boardButton, marginTop: space.stack, overflow: "hidden" }}
            >
              <View style={{ height: 4, borderRadius: 2, backgroundColor: c.chalkAccent, width: `${total ? (view.done / total) * 100 : 0}%` }} />
            </View>
          </View>
        ) : null}

        <View style={{ minHeight: 196, justifyContent: "center", paddingTop: space.margin, gap: space.item }}>
          {rolling !== null ? (
            <Text accessibilityLabel={t("draw.drawing")} style={{ ...chalk, fontSize: 28, lineHeight: 52, opacity: 0.75 }}>
              {rolling}
            </Text>
          ) : staged.length > 0 ? (
            staged.map(({ row, fallback }) => (
              <Animated.View
                key={row.student.id}
                layout={LinearTransition.springify().dampingRatio(1).duration(400)}
                entering={FadeIn.duration(180).reduceMotion(ReduceMotion.Never)}
                exiting={FadeOut.duration(120)}
                style={{ backgroundColor: c.boardPanel, borderRadius: radius.card, padding: space.inset, gap: space.item }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: space.item }}>
                  <Token number={row.number} tone="board" size={36} />
                  <View style={{ flex: 1 }}>
                    <Text
                      accessibilityLabel={t("draw.studentLabel", { name: row.student.name, number: row.number })}
                      style={{ ...chalk, fontSize: 22, lineHeight: 42 }}
                    >
                      {row.student.name}
                    </Text>
                    <Text style={{ fontSize: 13, color: fallback ? c.chalkAccent : c.chalkMuted }}>
                      {fallback
                        ? t("draw.fallback")
                        : row.status.lastCalledAt === null
                          ? t("draw.neverCalled")
                          : t("draw.lastCalled", { when: formatDay(row.status.lastCalledAt, now) })}
                    </Text>
                  </View>
                </View>
                {canJustify(row) ? (
                  // Four actions do not fit one line: saving the call takes its own.
                  <View style={{ gap: space.stack }}>
                    <View style={{ flexDirection: "row" }}>
                      <BoardButton label={t("draw.saveOne")} onPress={() => onSave(row)} primary />
                    </View>
                    <View style={{ flexDirection: "row", gap: space.stack }}>
                      <BoardButton label={t("draw.replace")} onPress={() => onReplace(row)} />
                      <BoardButton label={t("draw.absent")} onPress={() => onAbsent(row)} />
                      <BoardButton label={t("draw.justify")} onPress={() => onJustify(row)} />
                    </View>
                  </View>
                ) : (
                  <View style={{ flexDirection: "row", gap: space.stack }}>
                    <BoardButton label={t("draw.saveOne")} onPress={() => onSave(row)} primary grow={1.5} />
                    <BoardButton label={t("draw.replace")} onPress={() => onReplace(row)} />
                    <BoardButton label={t("draw.absent")} onPress={() => onAbsent(row)} />
                  </View>
                )}
              </Animated.View>
            ))
          ) : view && view.today.length > 0 ? (
            <View style={{ gap: space.inline }}>
              <Text style={{ fontSize: 13, fontWeight: "600", color: c.chalkMuted }}>{t("draw.today")}</Text>
              {view.today.map((row) => (
                <View key={row.student.id} style={{ flexDirection: "row", alignItems: "center", gap: space.item }}>
                  <Token number={row.number} tone="board" size={30} />
                  <Text style={{ ...chalk, flex: 1, fontSize: 22, lineHeight: 44 }}>{row.student.name}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text accessibilityRole="header" style={{ ...chalk, fontSize: 34, lineHeight: 64 }}>
              {view && view.rows.length === 0 ? t("draw.emptyList") : t("draw.prompt")}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

function BoardButton({ label, onPress, primary, grow = 1 }: { label: string; onPress: () => void; primary?: boolean; grow?: number }) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="active:opacity-70"
      style={{
        flexGrow: grow,
        flexBasis: 0,
        minHeight: 44,
        borderRadius: radius.control,
        paddingHorizontal: 6,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: primary ? c.chalk : c.boardButton,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "600", color: primary ? c.board : c.chalk, textAlign: "center" }}>{label}</Text>
    </Pressable>
  );
}
