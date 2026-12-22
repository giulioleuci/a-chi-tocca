import { router, useLocalSearchParams } from "expo-router";

import { NameField, useNameForm } from "@/components/app/NameForm";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useTranslation } from "@/lib/i18n";
import { optionalNameFormSchema } from "@/lib/schemas";
import { poolState } from "@/lib/selectors";
import { renameCycle, startCycle, useAppState } from "@/lib/store";

/** Starts a new round in a list, or renames the round `n`. The name is optional. */
export default function CycleForm() {
  const { pool, n } = useLocalSearchParams<{ pool: string; n?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const current = n ? poolState(state, pool, Date.now()).cycles.find((c) => c.cycleNumber === Number(n)) : undefined;
  const form = useNameForm(
    current?.name ?? "",
    (name) => {
      if (current) renameCycle(pool, current.cycleNumber, name);
      else startCycle(pool, name);
      router.back();
    },
    optionalNameFormSchema,
  );

  return (
    <SheetScreen>
      <NameField
        control={form.control}
        error={form.error}
        onSubmit={form.submit}
        label={t("cycleForm.name")}
        placeholder={t("cycleForm.placeholder")}
        autoFocus
        autoCapitalize="sentences"
      />
      <Text className="ml-inline text-sm text-muted-foreground">{t("cycleForm.hint")}</Text>
      <Button className="mt-stack" onPress={form.submit}>
        {t(current ? "common.save" : "cycleForm.create")}
      </Button>
    </SheetScreen>
  );
}
