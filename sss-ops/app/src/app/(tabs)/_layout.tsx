import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet } from "react-native";
import { F, useAppTheme } from "../../lib/theme";
import { useT } from "../../i18n";

type Glyph = keyof typeof MaterialCommunityIcons.glyphMap;
const icon = (on: Glyph, off: Glyph) => ({ color, focused }: { color: any; focused: boolean }) => <MaterialCommunityIcons name={focused ? on : off} color={color} size={25} />;

export default function TabsLayout() {
  const t = useT();
  const { colors, x } = useAppTheme();
  // No fixed tabBarStyle height: React Navigation adds the Android gesture/nav-bar inset itself.
  // A fixed height pushed the bar under the system buttons on edge-to-edge Android, hiding the tabs.
  return (
    <Tabs screenOptions={{
      tabBarStyle: { backgroundColor: x.card, borderTopColor: colors.outlineVariant, borderTopWidth: StyleSheet.hairlineWidth, elevation: 0 },
      tabBarActiveTintColor: x.ink, tabBarInactiveTintColor: x.muted,
      tabBarLabelStyle: { fontSize: 11.5, fontFamily: F.semibold },
      headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false, headerTintColor: x.ink,
      headerTitleAlign: "left", headerTitleStyle: { fontFamily: F.headBold, fontSize: 24 },
      sceneStyle: { backgroundColor: colors.background },
    }}>
      <Tabs.Screen name="index" options={{ title: t("dashboard"), headerShown: false, tabBarIcon: icon("view-dashboard", "view-dashboard-outline") }} />
      <Tabs.Screen name="reports" options={{ title: t("reports"), tabBarIcon: icon("clipboard-text", "clipboard-text-outline") }} />
      <Tabs.Screen name="expenses" options={{ title: t("expenses"), tabBarIcon: icon("wallet", "wallet-outline") }} />
      <Tabs.Screen name="more" options={{ title: t("more"), tabBarIcon: icon("view-grid", "view-grid-outline") }} />
    </Tabs>
  );
}
