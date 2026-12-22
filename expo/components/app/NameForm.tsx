import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type Control } from "react-hook-form";
import type { TextInputProps } from "react-native";

import { Input } from "@/components/ui/Input";
import { nameFormSchema, type NameForm } from "@/lib/schemas";

import { Field } from "./Field";

/** A form with one validated name; `onValid` receives it trimmed. Pass `optionalNameFormSchema` when it can be empty. */
export function useNameForm(initial: string, onValid: (name: string) => void, schema: typeof nameFormSchema = nameFormSchema) {
  const { control, handleSubmit, formState } = useForm<NameForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: initial },
  });
  const submit = () => {
    void handleSubmit(({ name }) => onValid(name))();
  };
  return { control, error: formState.errors.name?.message, submit };
}

interface NameFieldProps extends Pick<TextInputProps, "placeholder" | "autoFocus" | "autoCapitalize" | "textContentType"> {
  control: Control<NameForm>;
  label: string;
  error?: string;
  onSubmit: () => void;
}

export function NameField({ control, label, error, onSubmit, ...input }: NameFieldProps) {
  return (
    <Field label={label} error={error}>
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <Input
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            returnKeyType="done"
            onSubmitEditing={onSubmit}
            {...input}
          />
        )}
      />
    </Field>
  );
}
