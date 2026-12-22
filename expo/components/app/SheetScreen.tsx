import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";
import { space, useThemeColors } from "@/lib/theme";

/** The body of a sheet: one scroll view at its content's height that clears the keyboard. */
export function SheetScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{ ...readable, padding: space.margin, paddingBottom: space.margin + insets.bottom, gap: space.item }}
    >
      {children}
    </ScrollView>
  );
}
