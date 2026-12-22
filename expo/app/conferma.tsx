import { router, useLocalSearchParams } from "expo-router";
import { Pressable, View } from "react-native";

import { SheetScreen } from "@/components/app/SheetScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { openBackupFile } from "@/lib/backup";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { listPools, poolLabel } from "@/lib/selectors";
import { clearPoolHistory, clearSampleData, deleteClass, importBackup, newCycle, useAppState } from "@/lib/store";

type Action = "newCycle" | "clearSample" | "deleteClass" | "clearHistory" | "restore";

const copy: Record<Action, { title: TranslationKey; body: TranslationKey; action: TranslationKey; destructive: boolean }> = {
  newCycle: { title: "confirm.newCycle.title", body: "confirm.newCycle.body", action: "confirm.newCycle.action", destructive: false },
  clearSample: { title: "confirm.clearSample.title", body: "confirm.clearSample.body", action: "confirm.clearSample.action", destructive: true },
  deleteClass: { title: "confirm.deleteClass.title", body: "confirm.deleteClass.body", action: "confirm.deleteClass.action", destructive: true },
  clearHistory: { title: "confirm.clearHistory.title", body: "confirm.clearHistory.body", action: "confirm.clearHistory.action", destructive: true },
  restore: { title: "confirm.restore.title", body: "confirm.restore.body", action: "confirm.restore.action", destructive: false },
};

/** Asks once before a rare action that cannot be taken back. */
export default function ConfirmSheet() {
  const params = useLocalSearchParams<{ action: string; pool?: string; id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const action: Action = params.action in copy ? (params.action as Action) : "newCycle";
  const text = copy[action];
  const pool = listPools(state).find((p) => p.key === params.pool);
  const name = pool ? poolLabel(pool) : (state.classes.find((c) => c.id === params.id)?.name ?? "");

  async function confirm() {
    if (action === "newCycle" && params.pool) newCycle(params.pool);
    else if (action === "clearHistory" && params.pool) clearPoolHistory(params.pool);
    else if (action === "clearSample") clearSampleData();
    else if (action === "deleteClass" && params.id) deleteClass(params.id);
    else if (action === "restore") {
      let content: string | null = null;
      try {
        content = await openBackupFile();
      } catch {
        content = "";
      }
      if (content === null) return;
      const ok = importBackup(content);
      toast.show({ message: t(ok ? "toast.imported" : "toast.importFailed") });
    }
    router.back();
  }

  return (
    <SheetScreen>
      <Text accessibilityRole="header" className="text-[22px] font-bold text-foreground">
        {t(text.title, { name })}
      </Text>
      <Text className="text-[17px] text-muted-foreground">{t(text.body, { name })}</Text>
      <View className="mt-stack gap-stack">
        {text.destructive ? (
          <Pressable
            accessibilityRole="button"
            onPress={confirm}
            className="min-h-[52px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
          >
            <Text className="font-semibold text-destructive-foreground">{t(text.action)}</Text>
          </Pressable>
        ) : (
          <Button className="min-h-[52px]" onPress={confirm}>
            {t(text.action)}
          </Button>
        )}
        <Button variant="ghost" onPress={() => router.back()}>
          {t("common.cancel")}
        </Button>
      </View>
    </SheetScreen>
  );
}
