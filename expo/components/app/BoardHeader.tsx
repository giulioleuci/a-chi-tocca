import { SymbolView } from "expo-symbols";
import type { SFSymbol } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { readable } from "@/lib/layout";
import { symbolProps } from "@/lib/symbols";
import { chalkFont, space, useThemeColors } from "@/lib/theme";

interface BoardAction {
  icon: SFSymbol;
  label: string;
  onPress: () => void;
}

interface BoardHeaderProps {
  title: string;
  /** The app's own name is chalked by hand; a list's name is set in the system face. */
  handwritten?: boolean;
  leading?: BoardAction;
  trailing?: BoardAction;
}

/** The top line of a blackboard: where you are, with a way back on the left and one action on the right. */
export function BoardHeader({ title, handwritten, leading, trailing }: BoardHeaderProps) {
  const c = useThemeColors();
  return (
    <View style={{ ...readable, flexDirection: "row", alignItems: "center", gap: space.item, paddingHorizontal: space.margin }}>
      {leading ? <BoardIconButton {...leading} /> : null}
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={
          handwritten
            ? { flex: 1, fontFamily: chalkFont, fontSize: 28, lineHeight: 56, color: c.chalk }
            : { flex: 1, fontSize: 20, fontWeight: "700", color: c.chalk }
        }
      >
        {title}
      </Text>
      {trailing ? <BoardIconButton {...trailing} /> : null}
    </View>
  );
}

function BoardIconButton({ icon, label, onPress }: BoardAction) {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="active:opacity-70"
      style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.boardButton }}
    >
      <SymbolView {...symbolProps(icon)} size={22} tintColor={c.chalk} />
    </Pressable>
  );
}
