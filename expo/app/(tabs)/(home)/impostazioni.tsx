import { router } from "expo-router";
import { ScrollView, View } from "react-native";

import { AppearanceSettings } from "@/components/app/AppearanceSettings";
import { GroupingSwitch } from "@/components/app/GroupingSwitch";
import { Cell, Row, SectionTitle } from "@/components/app/List";
import { Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { saveBackupFile } from "@/lib/backup";
import { useTabBottomPadding } from "@/lib/chrome";
import { DAY_MS, dayIndex } from "@/lib/domain/extraction";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { exportBackup, setAutoAssignSubjects, useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

export default function SettingsScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const bottom = useTabBottomPadding();

  async function onExport() {
    const day = new Date(dayIndex(Date.now()) * DAY_MS).toISOString().slice(0, 10);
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
      <SectionTitle>{t("settings.appearance")}</SectionTitle>
      <AppearanceSettings />

      <SectionTitle className="mt-group">{t("settings.lists")}</SectionTitle>
      <GroupingSwitch />
      <Text className="mb-item ml-inset mt-stack text-sm text-muted-foreground">{t("grouping.hint")}</Text>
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
      <Text className="ml-inset mt-stack text-sm text-muted-foreground">{t("settings.backupHint")}</Text>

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

      <Text className="mt-pause text-center text-xs text-muted-foreground">{t("settings.footer")}</Text>
    </ScrollView>
  );
}
