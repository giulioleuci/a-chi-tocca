import { router } from "expo-router";
import { SectionList, View } from "react-native";

import { Row, SectionTitle } from "@/components/app/List";
import { EmptyState, HeaderActions } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { plural, useTabBottomPadding } from "@/lib/chrome";
import { useTranslation } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { activeClasses, activeSubjects, classStudents } from "@/lib/selectors";
import { useAppState } from "@/lib/store";
import { space } from "@/lib/theme";

interface Item {
  id: string;
  kind: "class" | "subject";
  title: string;
  detail?: string;
}

export default function ClassesScreen() {
  const state = useAppState();
  const { t } = useTranslation();
  const bottom = useTabBottomPadding();
  const subjects = activeSubjects(state);
  const classes: Item[] = activeClasses(state).map((c) => {
    const n = classStudents(state, c.id).length;
    const names = subjects.filter((x) => c.subjectIds.includes(x.id)).map((x) => x.name);
    return {
      id: c.id,
      kind: "class",
      title: c.name,
      detail: [t(plural(n, "classes.students_one", "classes.students_other"), { n }), names.join(", ")].filter(Boolean).join(" · "),
    };
  });
  const sections = [
    { title: t("classes.section"), data: classes },
    { title: t("classes.subjects"), data: subjects.map<Item>((s) => ({ id: s.id, kind: "subject", title: s.name })) },
  ];
  const empty = classes.length === 0 && subjects.length === 0;

  return (
    <>
      <HeaderActions
        actions={[
          {
            icon: "plus",
            label: t("common.add"),
            menu: [
              { label: t("classes.newClass"), icon: "person.3", onPress: () => router.push("/classe-form") },
              { label: t("classes.newSubject"), icon: "book", onPress: () => router.push("/materia-form") },
            ],
          },
        ]}
      />
      {empty ? (
        <View className="flex-1 bg-background" style={{ paddingBottom: bottom }}>
          <EmptyState
            title={t("classes.empty")}
            description={t("classes.emptyHint")}
            systemImage="person.3"
            action={{ label: t("draw.addClass"), onPress: () => router.push("/classe-form") }}
          />
        </View>
      ) : (
        <SectionList
          className="flex-1 bg-background"
          contentInsetAdjustmentBehavior="automatic"
          stickySectionHeadersEnabled={false}
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.item, paddingBottom: bottom }}
          renderSectionHeader={({ section }) => <SectionTitle className="mt-item">{section.title}</SectionTitle>}
          renderSectionFooter={({ section }) =>
            section.data.length === 0 ? (
              <Text className="ml-inset text-[15px] text-muted-foreground">
                {section.title === t("classes.subjects") ? t("classes.noSubjectsYet") : t("classes.empty")}
              </Text>
            ) : (
              <View className="h-[20px]" />
            )
          }
          renderItem={({ item, index, section }) => (
            <Row
              title={item.title}
              detail={item.detail}
              chevron
              first={index === 0}
              last={index === section.data.length - 1}
              onPress={() =>
                item.kind === "class"
                  ? router.push({ pathname: "/classi/[id]", params: { id: item.id } })
                  : router.push({ pathname: "/materia-form", params: { id: item.id } })
              }
            />
          )}
        />
      )}
    </>
  );
}
