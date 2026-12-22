import { Stack } from "expo-router";

import { platformStackOptions } from "@/components/native";
import { useStackHeader } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";

/** The home tab: the lists, then one list's draw screen and the pages opened from it. The tab bar stays in view. */
// A page opened directly, as after a reload, still has the section's first page under it.
export const unstable_settings = { initialRouteName: "index" };

export default function Layout() {
  const header = useStackHeader();
  const { t } = useTranslation();
  return (
    <Stack screenOptions={{ ...platformStackOptions, ...header, headerShown: true }}>
      <Stack.Screen name="index" options={{ headerShown: false, title: t("tab.home") }} />
      <Stack.Screen name="estrai" options={{ headerShown: false, title: t("draw.action") }} />
      <Stack.Screen name="giro" options={{ title: t("cycles.title") }} />
      <Stack.Screen name="gruppi" options={{ title: t("groups.title") }} />
      <Stack.Screen name="regole" options={{ title: t("rules.title") }} />
      <Stack.Screen name="impostazioni" options={{ title: t("settings.title") }} />
    </Stack>
  );
}
