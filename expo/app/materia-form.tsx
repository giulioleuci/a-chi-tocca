import { router, useLocalSearchParams } from "expo-router";

import { NameField, useNameForm } from "@/components/app/NameForm";
import { SheetScreen } from "@/components/app/SheetScreen";
import { Button } from "@/components/ui/Button";
import { useTranslation } from "@/lib/i18n";
import { addSubject, deleteSubject, renameSubject, useAppState } from "@/lib/store";
import { useUndoable } from "@/lib/undo";

export default function SubjectForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const undoable = useUndoable();
  const current = state.subjects.find((s) => s.id === id);
  const form = useNameForm(current?.name ?? "", (name) => {
    if (current) renameSubject(current.id, name);
    else addSubject(name);
    router.back();
  });

  function onDelete() {
    if (!current) return;
    undoable(() => deleteSubject(current.id), () => t("toast.subjectDeleted", { name: current.name }));
    router.back();
  }

  return (
    <SheetScreen>
      <NameField
        control={form.control}
        error={form.error}
        onSubmit={form.submit}
        label={t("subjectForm.name")}
        placeholder={t("subjectForm.placeholder")}
        autoFocus={!current}
        autoCapitalize="sentences"
      />
      <Button className="mt-stack min-h-[52px]" onPress={form.submit}>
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
