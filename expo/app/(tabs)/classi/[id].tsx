import { Redirect, router, Stack, useLocalSearchParams } from "expo-router";
import { FlatList, View } from "react-native";

import { Row } from "@/components/app/List";
import { Token } from "@/components/app/Token";
import { EmptyState, HeaderActions } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { plural, useTabBottomPadding } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { activeSubjects, classStudents } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

export default function ClassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAppState();
  const { t } = useTranslation();
  const bottom = useTabBottomPadding();
  const current = state.classes.find((c) => c.id === id && !c.deletedAt);
  if (!current) return <Redirect href="/classi" />;

  const students = classStudents(state, current.id);
  const subjects = activeSubjects(state).filter((s) => current.subjectIds.includes(s.id));
  const enrolled = (studentId: string) =>
    subjects.filter((s) => state.studentSubjects.some((x) => x.studentId === studentId && x.subjectId === s.id));
  const n = students.length;

  return (
    <>
      <Stack.Screen options={{ title: current.name }} />
      <HeaderActions
        actions={[
          {
            icon: "plus",
            label: t("draw.addStudents"),
            menu: [
              {
                label: t("class.addStudent"),
                icon: "person.badge.plus",
                onPress: () => router.push({ pathname: "/studente-form", params: { classId: current.id } }),
              },
              {
                label: t("class.paste"),
                icon: "doc.on.doc",
                onPress: () => router.push({ pathname: "/importa", params: { classId: current.id } }),
              },
            ],
          },
          {
            icon: "ellipsis.circle",
            label: t("common.more"),
            menu: [
              { label: t("class.edit"), icon: "pencil", onPress: () => router.push({ pathname: "/classe-form", params: { id: current.id } }) },
              { label: t("class.rules"), icon: "slider.horizontal.3", onPress: () => router.push({ pathname: "/classi/regole", params: { scope: current.id } }) },
              {
                label: t("class.delete"),
                icon: "trash",
                destructive: true,
                onPress: () => router.push({ pathname: "/conferma", params: { action: "deleteClass", id: current.id } }),
              },
            ],
          },
        ]}
      />
      {n === 0 ? (
        <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
          <EmptyState
            title={t("class.empty")}
            description={t("class.emptyHint")}
            systemImage="person.3"
            action={{ label: t("class.paste"), onPress: () => router.push({ pathname: "/importa", params: { classId: current.id } }) }}
          />
        </View>
      ) : (
        <FlatList
          className="flex-1 bg-background"
          contentInsetAdjustmentBehavior="automatic"
          data={students}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: bottom }}
          ListHeaderComponent={
            <Text className="mb-item ml-inset text-[15px] text-muted-foreground">
              {[
                t(plural(n, "classes.students_one", "classes.students_other"), { n }),
                subjects.length > 0 ? subjects.map((s) => s.name).join(", ") : t("classes.noSubjects"),
              ].join(" · ")}
            </Text>
          }
          renderItem={({ item, index }) => {
            const own = enrolled(item.id);
            return (
              <Row
                title={item.name}
                detail={subjects.length > 0 && own.length < subjects.length ? (own.length > 0 ? own.map((s) => s.name).join(", ") : t("class.noSubject")) : undefined}
                leading={<Token number={index + 1} />}
                chevron
                first={index === 0}
                last={index === n - 1}
                onPress={() => router.push({ pathname: "/studente-form", params: { classId: current.id, id: item.id } })}
              />
            );
          }}
        />
      )}
    </>
  );
}
