import { router, useLocalSearchParams } from "expo-router";
import { Pressable, View } from "react-native";

import { SheetScreen } from "@/components/app/SheetScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { openBackupFile } from "@/lib/backup";
import { useTranslation, type TranslationKey } from "@/lib/i18n";
import { listPools, poolLabel } from "@/lib/selectors";
import { clearPoolHistory, clearSampleData, deleteClass, importBackup, useAppState } from "@/lib/store";

interface Params {
  pool?: string;
  id?: string;
}

interface Confirmation {
  title: TranslationKey;
  body: TranslationKey;
  action: TranslationKey;
  destructive: boolean;
  /** Does it. Returns a message to show afterwards, or false when the person backed out. */
  run: (params: Params) => Promise<TranslationKey | false | void> | void;
}

async function restoreBackup(): Promise<TranslationKey | false> {
  let content: string | null;
  try {
    content = await openBackupFile();
  } catch {
    content = "";
  }
  if (content === null) return false;
  return importBackup(content) ? "toast.imported" : "toast.importFailed";
}

// The rare actions that cannot be taken back. Everything else happens at once with Undo.
const confirmations: Record<string, Confirmation> = {
  clearSample: {
    title: "confirm.clearSample.title",
    body: "confirm.clearSample.body",
    action: "confirm.clearSample.action",
    destructive: true,
    run: clearSampleData,
  },
  deleteClass: {
    title: "confirm.deleteClass.title",
    body: "confirm.deleteClass.body",
    action: "confirm.deleteClass.action",
    destructive: true,
    run: ({ id }) => {
      if (id) deleteClass(id);
    },
  },
  clearHistory: {
    title: "confirm.clearHistory.title",
    body: "confirm.clearHistory.body",
    action: "confirm.clearHistory.action",
    destructive: true,
    run: ({ pool }) => {
      if (pool) clearPoolHistory(pool);
    },
  },
  restore: {
    title: "confirm.restore.title",
    body: "confirm.restore.body",
    action: "confirm.restore.action",
    destructive: false,
    run: restoreBackup,
  },
};

/** Asks once before a rare action that cannot be taken back. */
export default function ConfirmSheet() {
  const params = useLocalSearchParams<{ action: string; pool?: string; id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const text = confirmations[params.action] ?? confirmations.restore;
  const pool = listPools(state).find((p) => p.key === params.pool);
  const name = pool ? poolLabel(pool) : (state.classes.find((c) => c.id === params.id)?.name ?? "");

  async function confirm() {
    const message = await text.run(params);
    if (message === false) return;
    if (message) toast.show({ message: t(message) });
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
