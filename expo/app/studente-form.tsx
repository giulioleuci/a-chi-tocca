import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";

import { Field } from "@/components/app/Field";
import { Cell, SectionTitle } from "@/components/app/List";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Toggle } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useTranslation } from "@/lib/i18n";
import { nameFormSchema, type NameForm } from "@/lib/schemas";
import { activeSubjects } from "@/lib/selectors";
import { addStudents, deleteStudent, restore, snapshot, updateStudent, useAppState } from "@/lib/store";

export default function StudentForm() {
  const { classId, id } = useLocalSearchParams<{ classId: string; id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const current = state.students.find((s) => s.id === id);
  const owner = state.classes.find((c) => c.id === (current?.classId ?? classId));
  const subjects = activeSubjects(state).filter((s) => owner?.subjectIds.includes(s.id));
  const [selected, setSelected] = useState<string[]>(() =>
    current ? state.studentSubjects.filter((x) => x.studentId === current.id).map((x) => x.subjectId) : [],
  );
  const { control, handleSubmit, formState } = useForm<NameForm>({
    resolver: zodResolver(nameFormSchema),
    defaultValues: { name: current?.name ?? "" },
  });

  const submit = handleSubmit(({ name }) => {
    if (current) updateStudent(current.id, name, selected);
    else if (owner) addStudents(owner.id, [name]);
    router.back();
  });
  const onSubmit = () => {
    void submit();
  };

  function onDelete() {
    if (!current) return;
    const previous = snapshot();
    deleteStudent(current.id);
    router.back();
    toast.show({
      message: t("toast.studentDeleted", { name: current.name }),
      action: { label: t("common.undo"), onPress: () => restore(previous) },
    });
  }

  return (
    <SheetScreen>
      <Field label={t("studentForm.name")} error={formState.errors.name?.message}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t("studentForm.placeholder")}
              autoFocus={!current}
              autoCapitalize="words"
              textContentType="name"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />
          )}
        />
      </Field>

      {current && subjects.length > 0 ? (
        <View className="mt-stack">
          <SectionTitle>{t("studentForm.subjects")}</SectionTitle>
          {subjects.map((subject, i) => (
            <Cell key={subject.id} first={i === 0} last={i === subjects.length - 1}>
              <Toggle
                label={subject.name}
                value={selected.includes(subject.id)}
                onChange={(on) => setSelected((list) => (on ? [...list, subject.id] : list.filter((x) => x !== subject.id)))}
              />
            </Cell>
          ))}
        </View>
      ) : null}

      <Button className="mt-stack min-h-[52px]" onPress={onSubmit}>
        {t("common.save")}
      </Button>
      {current ? (
        <Button variant="ghost" className="mt-stack" onPress={onDelete}>
          {t("studentForm.delete")}
        </Button>
      ) : null}
    </SheetScreen>
  );
}
