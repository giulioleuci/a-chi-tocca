import { router } from "expo-router";
import { ScrollView, Text as RNText, View } from "react-native";

import { Cell, Row, SectionTitle } from "@/components/app/List";
import { SegmentedControl, Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { saveBackupFile } from "@/lib/backup";
import { useTabBottomPadding } from "@/lib/chrome";
import type { GroupingMode } from "@/lib/domain/types";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { exportBackup, setAutoAssignSubjects, setGroupingMode, useAppState } from "@/lib/store";
import { chalkFont, space, useThemeColors } from "@/lib/theme";

export default function SettingsScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const bottom = useTabBottomPadding();
  const c = useThemeColors();

  async function onExport() {
    const day = new Date().toISOString().slice(0, 10);
    try {
      const result = await saveBackupFile(`a-chi-tocca-${day}.json`, exportBackup());
      if (result === "done") toast.show({ message: t("toast.exported") });
    } catch {
      toast.show({ message: t("toast.exportFailed") });
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: bottom }}
    >
      <SectionTitle>{t("settings.lists")}</SectionTitle>
      <SegmentedControl<GroupingMode>
        options={[
          { label: t("grouping.classSubject"), value: "classSubject" },
          { label: t("grouping.classOnly"), value: "classOnly" },
        ]}
        value={state.settings.groupingMode}
        onChange={setGroupingMode}
      />
      <Text className="mb-item ml-inset mt-stack text-[15px] text-muted-foreground">{t("grouping.hint")}</Text>
      <Cell>
        <Toggle
          label={t("settings.autoAssign")}
          detail={t("settings.autoAssignDetail")}
          value={state.settings.autoAssignSubjects}
          onChange={setAutoAssignSubjects}
        />
      </Cell>

      <SectionTitle className="mt-group">{t("settings.drawSection")}</SectionTitle>
      <Row title={t("settings.rules")} chevron onPress={() => router.push("/regole")} />

      <SectionTitle className="mt-group">{t("settings.backup")}</SectionTitle>
      <Row first last={false} title={t("settings.export")} chevron onPress={onExport} />
      <Row
        first={false}
        last
        title={t("settings.import")}
        chevron
        onPress={() => router.push({ pathname: "/conferma", params: { action: "restore" } })}
      />
      <Text className="ml-inset mt-stack text-[15px] text-muted-foreground">{t("settings.backupHint")}</Text>

      {state.settings.sample ? (
        <View className="mt-group">
          <SectionTitle>{t("settings.sample")}</SectionTitle>
          <Row
            destructive
            title={t("settings.clearSample")}
            onPress={() => router.push({ pathname: "/conferma", params: { action: "clearSample" } })}
          />
        </View>
      ) : null}

      <View className="mt-pause items-center gap-inline">
        <RNText style={{ fontFamily: chalkFont, fontSize: 22, lineHeight: 44, color: c.primary }}>{t("app.name")}</RNText>
        <Text className="text-[13px] text-muted-foreground">{t("settings.footer")}</Text>
      </View>
    </ScrollView>
  );
}
