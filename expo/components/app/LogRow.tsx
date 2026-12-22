import { View } from "react-native";

import { readable } from "@/lib/layout";
import type { LogItem } from "@/lib/log";
import { space } from "@/lib/theme";

import { Row, SectionTitle } from "./List";
import { Token } from "./Token";

/** One line of the call log: a day heading or a call. */
export function LogRow({ item }: { item: LogItem }) {
  return (
    <View style={{ ...readable, paddingHorizontal: space.margin }}>
      {item.type === "day" ? (
        <SectionTitle className="mt-margin">{item.label}</SectionTitle>
      ) : (
        <Row
          title={item.title}
          detail={item.detail}
          value={item.value}
          struck={item.struck}
          leading={item.number !== null ? <Token number={item.number} tone={item.struck ? "quiet" : "default"} /> : undefined}
          first={item.first}
          last={item.last}
        />
      )}
    </View>
  );
}
