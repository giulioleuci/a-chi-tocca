import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm } from "react-hook-form";

import { Field } from "@/components/app/Field";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useTranslation } from "@/lib/i18n";
import { nameFormSchema, type NameForm } from "@/lib/schemas";
import { addSubject, deleteSubject, renameSubject, restore, snapshot, useAppState } from "@/lib/store";

export default function SubjectForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const toast = useToast();
  const current = state.subjects.find((s) => s.id === id);
  const { control, handleSubmit, formState } = useForm<NameForm>({
    resolver: zodResolver(nameFormSchema),
    defaultValues: { name: current?.name ?? "" },
  });

  const submit = handleSubmit(({ name }) => {
    if (current) renameSubject(current.id, name);
    else addSubject(name);
    router.back();
  });
  const onSubmit = () => {
    void submit();
  };

  function onDelete() {
    if (!current) return;
    const previous = snapshot();
    deleteSubject(current.id);
    router.back();
    toast.show({
      message: t("toast.subjectDeleted", { name: current.name }),
      action: { label: t("common.undo"), onPress: () => restore(previous) },
    });
  }

  return (
    <SheetScreen>
      <Field label={t("subjectForm.name")} error={formState.errors.name?.message}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t("subjectForm.placeholder")}
              autoFocus={!current}
              autoCapitalize="sentences"
              returnKeyType="done"
              onSubmitEditing={onSubmit}
            />
          )}
        />
      </Field>
      <Button className="mt-stack min-h-[52px]" onPress={onSubmit}>
        {t("common.save")}
      </Button>
      {current ? (
        <Button variant="ghost" className="mt-stack" onPress={onDelete}>
          {t("subjectForm.delete")}
        </Button>
      ) : null}
    </SheetScreen>
  );
}
