// Gesture handler must load before navigation modules (Expo Router requirement).
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "../global.css";
import { PlaywriteITModerna_400Regular, useFonts } from "@expo-google-fonts/playwrite-it-moderna";
import Constants from "expo-constants";
import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colorScheme, vars } from "nativewind";
import { useLayoutEffect, useMemo } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { LovablePreviewErrorReporter } from "../components/lovable-preview-error-reporter";
import { isEmbeddedWeb, LovablePreviewSafeArea } from "../components/lovable-preview-safe-area";
import { LovablePreviewTextSelection } from "../components/lovable-preview-text-selection";
import { LovableSimulatorGuard } from "../components/lovable-simulator-guard";
import { platformStackOptions } from "../components/native/stackOptions";
import { OSBridge } from "../components/os/OSBridge";
import { ExpandHost } from "../components/ui/ExpandCard";
import { ReduceMotionSync, useEntranceReady } from "../lib/motion";
import { useStackHeader } from "../lib/chrome";
import { translate } from "../lib/i18n";
import { useSelected, useStoreReady } from "../lib/store";
import { accentVariables, useAccent, useAppColorScheme, useNavigationTheme } from "../lib/theme";
import { ToastHost } from "../components/ui/Toast";

// Only Quick view has a document; the phone's type check has no DOM types.
declare const document: {
  documentElement: {
    classList: { toggle(token: string, force?: boolean): void };
    style: { setProperty(name: string, value: string): void };
  };
};

const userInterfaceStyle = Constants.expoConfig?.userInterfaceStyle ?? "light";
// What "automatico" means: the phone's appearance, unless app.json pins one.
const systemScheme = userInterfaceStyle === "automatic" ? "system" : userInterfaceStyle;

// A screen opened directly by a reload gets the home screen under it, so back works.
// Resolved from existing routes: an anchor naming a missing route throws on launch.
const homeRoutes =
  __DEV__ && isEmbeddedWeb
    ? require.context("./", true, /^\.\/(?:(?:\([^/]+\)\/)?index|\([^/]+\)\/_layout)\.[jt]sx?$/)
    : null;

/** Returns the route name of the app's home screen, or undefined when there is no single one. */
function findHomeRoute(routeFiles: string[]): string | undefined {
  const groups = routeFiles
    .filter((file) => /\/index\.[jt]sx?$/.test(file))
    .map((file) => /^\.\/(\([^/]+\))\//.exec(file)?.[1]);
  if (groups.includes(undefined)) return "index";
  if (groups.length !== 1) return undefined;
  // A group without its own _layout names its home route "(group)/index".
  const group = groups[0];
  // Expo Router splits an array group such as "(home,search)" into routes named per member.
  if (group?.includes(",")) return undefined;
  return routeFiles.some((file) => file.startsWith(`./${group}/_layout.`)) ? group : `${group}/index`;
}

// Short tasks open as sheets at the height of their content.
const sheet = {
  presentation: "formSheet",
  sheetAllowedDetents: "fitToContents",
  sheetGrabberVisible: true,
  headerShown: true,
} as const;

export const unstable_settings = {
  get anchor() {
    return homeRoutes ? findHomeRoute(homeRoutes.keys()) : undefined;
  },
};

export default function RootLayout() {
  const scheme = useAppColorScheme();
  const accent = useAccent();
  const themeMode = useSelected((state) => state.settings.themeMode);
  const navigationTheme = useNavigationTheme();
  const entranceReady = useEntranceReady();
  const storeReady = useStoreReady();
  const header = useStackHeader();
  // The chalk handwriting; if it cannot load, names fall back to the system face.
  const [fontsLoaded, fontError] = useFonts({ PlaywriteITModerna_400Regular });

  useLayoutEffect(() => {
    // The teacher's choice in Impostazioni; "automatico" follows the phone.
    if (storeReady) colorScheme.set(themeMode === "system" ? systemScheme : themeMode);
  }, [storeReady, themeMode]);

  useLayoutEffect(() => {
    // NativeWind's web store follows the OS while unpinned but only toggles <html>'s `dark` class from set().
    if (Platform.OS !== "web") return;
    document.documentElement.classList.toggle("dark", scheme === "dark");
  }, [scheme]);

  const accentVars = useMemo(() => accentVariables(accent, scheme), [accent, scheme]);
  useLayoutEffect(() => {
    // Sheets and menus can render outside the app's root on web, so the page itself carries the accent too.
    if (Platform.OS !== "web") return;
    for (const [name, value] of Object.entries(accentVars)) document.documentElement.style.setProperty(name, value);
  }, [accentVars]);

  // A few milliseconds on Android and web, while storage answers which screens have had their entrance.
  if (!entranceReady || !storeReady || (!fontsLoaded && !fontError)) return null;

  return (
    // Native gesture components need this root, and Expo Router does not provide it.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <LovablePreviewErrorReporter>
          <LovablePreviewSafeArea>
            <LovableSimulatorGuard>
              <ThemeProvider value={navigationTheme}>
               <View style={[{ flex: 1 }, vars(accentVars)]}>
                <LovablePreviewTextSelection />
                <ReduceMotionSync />
                <OSBridge />
                <StatusBar style="auto" />
                <ExpandHost>
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      ...platformStackOptions,
                      ...header,
                    }}
                  >
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="estrai" />
                    <Stack.Screen name="impostazioni" options={{ headerShown: true, title: translate("settings.title") }} />
                    <Stack.Screen name="regole" options={{ headerShown: true, title: translate("rules.title") }} />
                    <Stack.Screen name="giro" options={{ headerShown: true, title: translate("cycles.title") }} />
                    <Stack.Screen name="gruppi" options={{ headerShown: true, title: translate("groups.title") }} />
                    <Stack.Screen name="volontario" options={{ ...sheet, title: translate("volunteer.title") }} />
                    <Stack.Screen name="studente" options={{ ...sheet, title: translate("student.sheetTitle") }} />
                    <Stack.Screen name="conferma" options={{ ...sheet, title: translate("confirm.title") }} />
                    <Stack.Screen name="classe-form" options={{ ...sheet, title: translate("classForm.title") }} />
                    <Stack.Screen name="studente-form" options={{ ...sheet, title: translate("studentForm.title") }} />
                    <Stack.Screen name="materia-form" options={{ ...sheet, title: translate("subjectForm.title") }} />
                    <Stack.Screen name="giro-form" options={{ ...sheet, title: translate("cycleForm.title") }} />
                    <Stack.Screen name="importa" options={{ ...sheet, title: translate("import.title") }} />
                  </Stack>
                </ExpandHost>
                <ToastHost />
               </View>
              </ThemeProvider>
            </LovableSimulatorGuard>
          </LovablePreviewSafeArea>
        </LovablePreviewErrorReporter>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
