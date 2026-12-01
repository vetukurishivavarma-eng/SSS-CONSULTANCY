import { Tabs } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "react-native-paper";
import { useT } from "../../i18n";

const icon = (name: keyof typeof MaterialCommunityIcons.glyphMap) => ({ color, size }: { color: any; size: number }) => <MaterialCommunityIcons name={name} color={color} size={size + 2} />;
export default function TabsLayout() {
  const t = useT();
  const { colors } = useTheme();
  return (
    <Tabs screenOptions={{ tabBarStyle: { height: 68, paddingBottom: 8, backgroundColor: colors.surface }, tabBarActiveTintColor: colors.primary,
      headerStyle: { backgroundColor: colors.surface }, headerTintColor: colors.onSurface, tabBarLabelStyle: { fontSize: 12 } }}>
      <Tabs.Screen name="index" options={{ title: t("dashboard"), tabBarIcon: icon("view-dashboard") }} />
      <Tabs.Screen name="reports" options={{ title: t("reports"), tabBarIcon: icon("clipboard-text") }} />
      <Tabs.Screen name="expenses" options={{ title: t("expenses"), tabBarIcon: icon("receipt") }} />
      <Tabs.Screen name="more" options={{ title: t("more"), tabBarIcon: icon("menu") }} />
    </Tabs>
  );
}
