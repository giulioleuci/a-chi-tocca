import { Pressable, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { ACCENT_IDS, type ThemeMode } from "@/lib/domain/types";
import { tick } from "@/lib/haptics";
import { useTranslation } from "@/lib/i18n";
import { setAccent, setThemeMode, useSelected } from "@/lib/store";
import { accents, useAccent, useThemeColors } from "@/lib/theme";

import { Cell } from "./List";

/** Light, dark or the phone's own appearance, and the colour of the blackboard and of the app's accent. */
export function AppearanceSettings() {
  const { t } = useTranslation();
  const c = useThemeColors();
  const mode = useSelected((state) => state.settings.themeMode);
  const accent = useAccent();

  return (
    <View className="gap-item">
      <SegmentedControl<ThemeMode>
        options={[
          { label: t("theme.system"), value: "system" },
          { label: t("theme.light"), value: "light" },
          { label: t("theme.dark"), value: "dark" },
        ]}
        value={mode}
        onChange={setThemeMode}
      />
      <Cell>
        <View className="flex-row items-center justify-between">
          <Text className="text-[17px] text-foreground">{t("theme.color")}</Text>
          <Text className="text-[15px] text-muted-foreground">{t(`theme.accent.${accent}`)}</Text>
        </View>
        <View accessibilityRole="radiogroup" className="mt-stack flex-row flex-wrap justify-between">
          {ACCENT_IDS.map((id) => {
            const selected = id === accent;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityLabel={t(`theme.accent.${id}`)}
                aria-checked={selected}
                onPress={() => {
                  if (!selected) tick();
                  setAccent(id);
                }}
                className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:opacity-70"
                style={{ borderWidth: 2, borderColor: selected ? c.foreground : "transparent" }}
              >
                <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: accents[id].light.board }} />
              </Pressable>
            );
          })}
        </View>
      </Cell>
    </View>
  );
}
