import { Link, Stack } from "expo-router";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useTranslation } from "@/lib/i18n";

export default function NotFoundScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t("notFound.title") }} />
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text variant="title" className="mb-4">
          {t("notFound.title")}
        </Text>
        <Link href="/" asChild>
          <Pressable className="min-h-[48px] min-w-[48px] items-center justify-center px-4">
            <Text className="text-primary underline">{t("notFound.home")}</Text>
          </Pressable>
        </Link>
      </View>
    </>
  );
}
