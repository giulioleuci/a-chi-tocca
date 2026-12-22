import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { NameField, useNameForm } from "@/components/app/NameForm";
import { SheetScreen } from "@/components/app/SheetScreen";
import { SubjectToggles } from "@/components/app/SubjectToggles";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useTranslation } from "@/lib/i18n";
import { activeSubjects } from "@/lib/selectors";
import { addClass, updateClass, useAppState } from "@/lib/store";

/** A class: its name and which of the existing subjects it has. */
export default function ClassForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const current = state.classes.find((c) => c.id === id);
  const subjects = activeSubjects(state);
  const [selected, setSelected] = useState<string[]>(current?.subjectIds ?? []);
  const form = useNameForm(current?.name ?? "", (name) => {
    if (current) {
      updateClass(current.id, name, selected);
      router.back();
    } else {
      const classId = addClass(name, selected);
      router.back();
      router.push({ pathname: "/classi/[id]", params: { id: classId } });
    }
  });

  return (
    <SheetScreen>
      <NameField
        control={form.control}
        error={form.error}
        onSubmit={form.submit}
        label={t("classForm.name")}
        placeholder={t("classForm.placeholder")}
        autoFocus={!current}
        autoCapitalize="characters"
      />
      {subjects.length > 0 ? (
        <SubjectToggles title={t("classForm.subjects")} subjects={subjects} selected={selected} onChange={setSelected} />
      ) : (
        <Text className="ml-inline text-sm text-muted-foreground">{t("classForm.noSubjects")}</Text>
      )}
      <Button variant="ghost" onPress={() => router.push("/materia-form")}>
        {t("classes.newSubject")}
      </Button>
      <Button className="mt-stack" onPress={form.submit}>
        {t("common.save")}
      </Button>
    </SheetScreen>
  );
}
