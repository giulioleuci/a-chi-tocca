import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { isTranslationKey, useTranslation } from "@/lib/i18n";

/** A labelled form field with its validation message beneath it. */
export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <View className="gap-stack">
      <Text className="ml-inline text-[15px] font-medium text-foreground">{label}</Text>
      {children}
      {isTranslationKey(error) ? <Text className="ml-inline text-[15px] text-destructive">{t(error)}</Text> : null}
    </View>
  );
}
