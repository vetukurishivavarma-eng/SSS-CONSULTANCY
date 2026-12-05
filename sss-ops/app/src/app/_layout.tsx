import { useEffect, useState } from "react";
import { Stack, router, useSegments } from "expo-router";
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

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } });

function Gate() {
  const { user, ready } = useAuth();
  const seg = useSegments();
  const t = useT();
  const theme = useAppTheme();
  useEffect(() => {
    if (!ready) return;
    const onLogin = seg[0] === "login";
    if (!user && !onLogin) router.replace("/login");
    if (user && onLogin) router.replace("/");
  }, [user, ready, seg]);
  useEffect(() => (user ? startAutoSync() : undefined), [user]);
  if (!ready) return <Loading />;
  const h = { headerStyle: { backgroundColor: theme.colors.background }, headerTintColor: theme.x.ink, headerShadowVisible: false,
    headerTitleStyle: { fontFamily: F.head, fontSize: 19 }, contentStyle: { backgroundColor: theme.colors.background } };
  return (
    <Stack screenOptions={h}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="r/[res]/index" options={{ title: "" }} />
      <Stack.Screen name="r/[res]/[id]" options={{ title: "" }} />
      <Stack.Screen name="project/[id]" options={{ title: t("projects") }} />
      <Stack.Screen name="po/[id]" options={{ title: t("purchaseOrders") }} />
      <Stack.Screen name="award/[id]" options={{ title: t("award") }} />
      <Stack.Screen name="report/new" options={{ title: t("newReport") }} />
      <Stack.Screen name="ledger-summary" options={{ title: t("ledger") }} />
      <Stack.Screen name="settings" options={{ title: t("settings") }} />
      <Stack.Screen name="audit" options={{ title: t("auditLog") }} />
      <Stack.Screen name="enquiry/[id]" options={{ title: t("enquiries") }} />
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
