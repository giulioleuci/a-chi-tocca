import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";

import { Field } from "@/components/app/Field";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { plural } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";
import { importFormSchema, parseStudentList, type ImportForm } from "@/lib/schemas";
import { addStudents } from "@/lib/store";

/** Paste a class list, one name per line. */
export default function ImportSheet() {
  const { classId } = useLocalSearchParams<{ classId: string }>();
  const { t } = useTranslation();
  const toast = useToast();
  const { control, handleSubmit, formState } = useForm<ImportForm>({
    resolver: zodResolver(importFormSchema),
    defaultValues: { text: "" },
  });
  const text = useWatch({ control, name: "text" });
  const found = parseStudentList(text).length;

  const submit = handleSubmit((values) => {
    const added = addStudents(classId, parseStudentList(values.text));
    router.back();
    toast.show({ message: t(plural(added, "toast.studentsAdded_one", "toast.studentsAdded_other"), { n: added }) });
  });
  const onSubmit = () => {
    void submit();
  };

  return (
    <SheetScreen>
      <Field label={t("import.label")} error={formState.errors.text?.message}>
        <Controller
          control={control}
          name="text"
          render={({ field }) => (
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t("import.placeholder")}
              multiline
              autoFocus
              autoCapitalize="words"
              autoCorrect={false}
              textAlignVertical="top"
              className="min-h-[180px]"
            />
          )}
        />
      </Field>
      <Text className="ml-inline text-[15px] text-muted-foreground">
        {found === 0 ? t("import.count_zero") : t(plural(found, "import.count_one", "import.count_other"), { n: found })}
      </Text>
      <Button className="mt-stack min-h-[52px]" onPress={onSubmit}>
        {t("import.action")}
      </Button>
    </SheetScreen>
  );
}
