import { View } from "react-native";

import { Toggle } from "@/components/native";
import type { SubjectEntity } from "@/lib/domain/types";

import { Cell, SectionTitle } from "./List";

interface SubjectTogglesProps {
  title: string;
  subjects: SubjectEntity[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

/** Existing subjects, each switched on or off. Subjects are created in the Classi tab, not here. */
export function SubjectToggles({ title, subjects, selected, onChange }: SubjectTogglesProps) {
  return (
    <View className="mt-stack">
      <SectionTitle>{title}</SectionTitle>
      {subjects.map((subject, i) => (
        <Cell key={subject.id} first={i === 0} last={i === subjects.length - 1}>
          <Toggle
            label={subject.name}
            value={selected.includes(subject.id)}
            onChange={(on) => onChange(on ? [...selected, subject.id] : selected.filter((x) => x !== subject.id))}
          />
        </Cell>
      ))}
    </View>
  );
}
