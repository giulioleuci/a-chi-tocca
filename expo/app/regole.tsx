import { useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cell, SectionTitle } from "@/components/app/List";
import { SegmentedControl, Stepper, Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { plural } from "@/lib/chrome";
import { parsePoolKey, resolveRules } from "@/lib/domain/rules";
import type { FairnessMode, RuleConfig } from "@/lib/domain/types";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { listPools, poolLabel } from "@/lib/selectors";
import { clearRuleOverride, setRules, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

/** The draw rules: the general ones, or those of one class or one list when `scope` names it. */
export default function RulesScreen() {
  const { scope } = useLocalSearchParams<{ scope?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const target = scope ? parsePoolKey(scope) : null;
  const rules: RuleConfig = target ? resolveRules(state.rules, state.ruleOverrides, target.classId, target.subjectId) : state.rules;
  const pool = scope ? listPools(state).find((p) => p.key === scope) : undefined;
  const scopeName = pool ? poolLabel(pool) : target ? (state.classes.find((c) => c.id === target.classId)?.name ?? "") : "";
  const own = scope ? Object.keys(state.ruleOverrides[scope] ?? {}).length > 0 : false;
  const set = (patch: Partial<RuleConfig>) => setRules(scope ?? null, patch);
  const days = (n: number) => t(plural(n, "rules.days_one", "rules.days_other"), { n });
  const hint = { strict: "rules.fairness.strictHint", weighted: "rules.fairness.weightedHint", pure: "rules.fairness.pureHint" } as const;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.margin + insets.bottom }}
    >
      {scope ? (
        <View className="mb-group gap-stack">
          <Text className="text-[15px] text-muted-foreground">
            {t(own ? "rules.scopeNote" : "rules.scopeInherit", { name: scopeName })}
          </Text>
          {own ? (
            <Button variant="tinted" onPress={() => clearRuleOverride(scope)}>
              {t("rules.useGeneral")}
            </Button>
          ) : null}
        </View>
      ) : null}

      <SectionTitle>{t("rules.cycle")}</SectionTitle>
      <Cell first last={false}>
        <Stepper
          label={t("rules.callsPerCycle")}
          detail={t("rules.callsPerCycleDetail")}
          value={rules.callsPerCycle}
          min={1}
          max={10}
          onChange={(callsPerCycle) => set({ callsPerCycle })}
        />
      </Cell>
      <Cell first={false} last={false}>
        <Stepper
          label={t("rules.cooldown")}
          detail={t("rules.cooldownDetail")}
          value={rules.cooldownDays}
          min={0}
          max={60}
          format={(n) => (n === 0 ? t("rules.cooldownNone") : days(n))}
          onChange={(cooldownDays) => set({ cooldownDays })}
        />
      </Cell>
      <Cell first={false} last={!rules.autoResetEnabled}>
        <Toggle
          label={t("rules.autoReset")}
          detail={t("rules.autoResetDetail")}
          value={rules.autoResetEnabled}
          onChange={(autoResetEnabled) => set({ autoResetEnabled })}
        />
      </Cell>
      {rules.autoResetEnabled ? (
        <Cell first={false} last>
          <Stepper
            label={t("rules.autoResetEvery")}
            value={rules.autoResetDays}
            min={1}
            max={180}
            format={days}
            onChange={(autoResetDays) => set({ autoResetDays })}
          />
        </Cell>
      ) : null}

      <SectionTitle className="mt-group">{t("rules.fairness")}</SectionTitle>
      <SegmentedControl<FairnessMode>
        options={[
          { label: t("rules.fairness.strict"), value: "strict" },
          { label: t("rules.fairness.weighted"), value: "weighted" },
          { label: t("rules.fairness.pure"), value: "pure" },
        ]}
        value={rules.fairness}
        onChange={(fairness) => set({ fairness })}
      />
      <Text className="ml-inset mt-stack text-[15px] text-muted-foreground">{t(hint[rules.fairness])}</Text>

      <SectionTitle className="mt-group">{t("rules.justifications")}</SectionTitle>
      <Cell>
        <Stepper
          label={t("rules.maxJustifications")}
          detail={t("rules.maxJustificationsDetail")}
          value={rules.maxJustifications}
          min={0}
          max={20}
          format={(n) => (n === 0 ? t("rules.justificationsNone") : String(n))}
          onChange={(maxJustifications) => set({ maxJustifications })}
        />
      </Cell>

      <SectionTitle className="mt-group">{t("rules.absences")}</SectionTitle>
      <Cell first last={false}>
        <Toggle
          label={t("rules.excludeAbsent")}
          detail={t("rules.excludeAbsentDetail")}
          value={rules.excludeAbsentToday}
          onChange={(excludeAbsentToday) => set({ excludeAbsentToday })}
        />
      </Cell>
      <Cell first={false} last={false}>
        <Toggle
          label={t("rules.absencesCooldown")}
          detail={t("rules.absencesCooldownDetail")}
          value={rules.absencesAffectCooldown}
          onChange={(absencesAffectCooldown) => set({ absencesAffectCooldown })}
        />
      </Cell>
      <Cell first={false} last>
        <Toggle
          label={t("rules.consecutive")}
          detail={t("rules.consecutiveDetail")}
          value={rules.preventConsecutiveDays}
          onChange={(preventConsecutiveDays) => set({ preventConsecutiveDays })}
        />
      </Cell>
    </ScrollView>
  );
}
