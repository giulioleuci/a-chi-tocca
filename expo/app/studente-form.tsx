import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { NameField, useNameForm } from "@/components/app/NameForm";
import { SheetScreen } from "@/components/app/SheetScreen";
import { SubjectToggles } from "@/components/app/SubjectToggles";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { useTranslation } from "@/lib/i18n";
import { activeSubjects } from "@/lib/selectors";
import { addStudents, deleteStudent, updateStudent, useAppState } from "@/lib/store";
import { useUndoable } from "@/lib/undo";

export default function StudentForm() {
  const { classId, id } = useLocalSearchParams<{ classId: string; id?: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const undoable = useUndoable();
  const toast = useToast();
  const current = state.students.find((s) => s.id === id);
  const owner = state.classes.find((c) => c.id === (current?.classId ?? classId));
  const subjects = activeSubjects(state).filter((s) => owner?.subjectIds.includes(s.id));
  const [selected, setSelected] = useState<string[]>(() =>
    current ? state.studentSubjects.filter((x) => x.studentId === current.id).map((x) => x.subjectId) : [],
  );
  const form = useNameForm(current?.name ?? "", (name) => {
    if (current) updateStudent(current.id, name, selected);
    else if (owner && addStudents(owner.id, [name]) === 0) toast.show({ message: t("toast.studentExists", { name }) });
    router.back();
  });

  function onDelete() {
    if (!current) return;
    undoable(() => deleteStudent(current.id), () => t("toast.studentDeleted", { name: current.name }));
    router.back();
  }

  return (
    <SheetScreen>
      <NameField
        control={form.control}
        error={form.error}
        onSubmit={form.submit}
        label={t("studentForm.name")}
        placeholder={t("studentForm.placeholder")}
        autoFocus={!current}
        autoCapitalize="words"
        textContentType="name"
      />
      {current && subjects.length > 0 ? (
        <SubjectToggles title={t("studentForm.subjects")} subjects={subjects} selected={selected} onChange={setSelected} />
      ) : null}
      <Button className="mt-stack" onPress={form.submit}>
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
