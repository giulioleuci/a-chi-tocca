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
import { useTranslation } from "@/lib/i18n";
import { nameFormSchema, nameSchema, type NameForm } from "@/lib/schemas";
import { activeSubjects } from "@/lib/selectors";
import { addClass, addSubject, updateClass, useAppState } from "@/lib/store";

export default function ClassForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const current = state.classes.find((c) => c.id === id);
  const subjects = activeSubjects(state);
  const [selected, setSelected] = useState<string[]>(current?.subjectIds ?? []);
  const [newSubject, setNewSubject] = useState("");
  const { control, handleSubmit, formState } = useForm<NameForm>({
    resolver: zodResolver(nameFormSchema),
    defaultValues: { name: current?.name ?? "" },
  });

  const toggle = (subjectId: string, on: boolean) =>
    setSelected((list) => (on ? [...list, subjectId] : list.filter((x) => x !== subjectId)));

  function onAddSubject() {
    const parsed = nameSchema.safeParse(newSubject);
    if (!parsed.success) return;
    const subjectId = addSubject(parsed.data);
    setSelected((list) => [...list, subjectId]);
    setNewSubject("");
  }

  const submit = handleSubmit(({ name }) => {
    if (current) {
      updateClass(current.id, name, selected);
      router.back();
    } else {
      const classId = addClass(name, selected);
      router.back();
      router.push({ pathname: "/classi/[id]", params: { id: classId } });
    }
  });
  const onSubmit = () => {
    void submit();
  };

  return (
    <SheetScreen>
      <Field label={t("classForm.name")} error={formState.errors.name?.message}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t("classForm.placeholder")}
              autoFocus={!current}
              autoCapitalize="characters"
              returnKeyType="done"
            />
          )}
        />
      </Field>

      <View className="mt-stack">
        <SectionTitle>{t("classForm.subjects")}</SectionTitle>
        {subjects.map((subject, i) => (
          <Cell key={subject.id} first={i === 0} last={false}>
            <Toggle label={subject.name} value={selected.includes(subject.id)} onChange={(on) => toggle(subject.id, on)} />
          </Cell>
        ))}
        <Cell first={subjects.length === 0} last>
          <View className="flex-row items-center gap-stack">
            <Input
              className="flex-1"
              value={newSubject}
              onChangeText={setNewSubject}
              placeholder={t("classForm.newSubject")}
              onSubmitEditing={onAddSubject}
              returnKeyType="done"
              accessibilityLabel={t("classForm.newSubject")}
            />
            <Button variant="tinted" onPress={onAddSubject}>
              {t("common.add")}
            </Button>
          </View>
        </Cell>
      </View>

      <Button className="mt-stack min-h-[52px]" onPress={onSubmit}>
        {t("common.save")}
      </Button>
    </SheetScreen>
  );
}
