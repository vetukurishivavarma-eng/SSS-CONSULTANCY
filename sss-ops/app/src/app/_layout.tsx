import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Stack, router, useSegments, type ErrorBoundaryProps } from "expo-router";
import * as Updates from "expo-updates";
import { PaperProvider } from "react-native-paper";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "../lib/auth";
import { F, useAppTheme, useResolvedTheme } from "../lib/theme";
import { useFonts } from "expo-font";
// Per-weight imports: the package index requires every weight (~11 MB of fonts in the APK).
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { SpaceGrotesk_600SemiBold } from "@expo-google-fonts/space-grotesk/600SemiBold";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk/700Bold";
import { loadApiUrl } from "../lib/config";
import { loadTheme } from "../lib/theme";
import { loadLang, useT } from "../i18n";
import { startAutoSync } from "../lib/sync";
import { Loading } from "../components/ui";
import { UpdateBanner } from "../components/UpdateBanner";
import { clearSession } from "../lib/api";

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

function Gate() {
  const { user, ready } = useAuth();
  const seg = useSegments();
  const t = useT();
  const theme = useAppTheme();
  useEffect(() => {
    if (!ready) return;
    const onLogin = seg[0] === "login";
    // Settings stays reachable while signed out (server URL from the login screen).
    if (!user && !onLogin && seg[0] !== "settings") router.replace("/login");
    if (user && onLogin) router.replace("/");
  }, [user, ready, seg]);
  useEffect(() => (user ? startAutoSync() : undefined), [user]);
  if (!ready) return <Loading />;
  const h = { headerStyle: { backgroundColor: theme.colors.background }, headerTintColor: theme.x.ink, headerShadowVisible: false,
    headerTitleStyle: { fontFamily: F.head, fontSize: 19 }, contentStyle: { backgroundColor: theme.colors.background } };
  return (
    <Stack screenOptions={h}>
      {/* Signed-out users never render the app screens: they used to crash for a frame on sign-out (user was null) -> blank screen. */}
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="r/[res]/index" options={{ title: "" }} />
        <Stack.Screen name="r/[res]/[id]" options={{ title: "" }} />
        <Stack.Screen name="project/[id]" options={{ title: t("projects") }} />
        <Stack.Screen name="po/[id]" options={{ title: t("purchaseOrders") }} />
        <Stack.Screen name="award/[id]" options={{ title: t("award") }} />
        <Stack.Screen name="report/new" options={{ title: t("newReport") }} />
        <Stack.Screen name="ledger-summary" options={{ title: t("ledger") }} />
        <Stack.Screen name="audit" options={{ title: t("auditLog") }} />
        <Stack.Screen name="enquiry/[id]" options={{ title: t("enquiries") }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Screen name="settings" options={{ title: t("settings") }} />
    </Stack>
  );
}

function Themed() {
  const theme = useResolvedTheme();
  return (
    <PaperProvider theme={theme}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <AuthProvider><Gate /></AuthProvider>
      <UpdateBanner />
    </PaperProvider>
  );
}

export default function Root() {
  const [ok, setOk] = useState(false);
  // Fonts ship inside the JS update; if they fail to load the app still opens with system fonts.
  const [fontsOk, fontErr] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold });
  useEffect(() => { Promise.all([loadApiUrl(), loadTheme(), loadLang()]).finally(() => setOk(true)); }, []);
  return <QueryClientProvider client={qc}>{ok && (fontsOk || fontErr) ? <Themed /> : null}</QueryClientProvider>;
}

// Last line of defence: any crash while rendering shows this instead of a blank screen.
// Plain React Native only (no theme/i18n providers): those may be what failed.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const btn = (label: string, onPress: () => void, primary = false) => (
    <Pressable onPress={onPress} style={{ backgroundColor: primary ? "#E8A33D" : "transparent", borderColor: "#E8A33D", borderWidth: 1.5,
      borderRadius: 14, paddingVertical: 14, alignItems: "center" }}>
      <Text style={{ color: primary ? "#14213D" : "#F7F5F0", fontSize: 16, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
  const restart = () => { Updates.reloadAsync().catch(() => retry()); };
  return (
    <View style={{ flex: 1, backgroundColor: "#14213D", justifyContent: "center", padding: 28, gap: 14 }}>
      <Text style={{ color: "#F7F5F0", fontSize: 24, fontWeight: "700" }}>Something went wrong</Text>
      <Text style={{ color: "#C9CED8", fontSize: 14, lineHeight: 20 }}>The screen could not be shown. Your saved data and queued reports are safe.</Text>
      <Text style={{ color: "#8A93A6", fontSize: 12 }} numberOfLines={3}>{error?.message}</Text>
      <View style={{ height: 8 }} />
      {btn("Try again", retry, true)}
      {btn("Restart app", restart)}
      {btn("Sign out", () => { clearSession().finally(restart); })}
    </View>
  );
}
