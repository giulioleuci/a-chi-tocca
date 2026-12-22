import { Stack } from "expo-router";

import { platformStackOptions } from "@/components/native";
import { useStackHeader } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";

// A page opened directly, as after a reload, still has the section's first page under it.
export const unstable_settings = { initialRouteName: "index" };

export default function Layout() {
  const header = useStackHeader();
  const { t } = useTranslation();
  return (
    <Stack screenOptions={{ ...platformStackOptions, ...header, headerShown: true }}>
      <Stack.Screen name="index" options={{ title: t("classes.title"), headerLargeTitleEnabled: true }} />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="regole" options={{ title: t("rules.title") }} />
    </Stack>
  );
}
