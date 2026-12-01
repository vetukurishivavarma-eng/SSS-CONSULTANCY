import { type ReactNode } from "react";
import { ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { ActivityIndicator, Button, Card, Chip, Text, useTheme } from "react-native-paper";
import { TAP } from "../lib/theme";
import { useT } from "../i18n";
import type { Badge } from "../lib/resources";

export const Screen = ({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: ViewStyle }) => {
  const { colors } = useTheme();
  const s = [{ flex: 1, backgroundColor: colors.background }, style];
  return scroll ? <ScrollView style={s} contentContainerStyle={{ padding: 16, paddingBottom: 96, gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={s}>{children}</View>;
};
export const BigButton = (p: React.ComponentProps<typeof Button>) => (
  <Button mode="contained" {...p} contentStyle={[{ minHeight: TAP }, p.contentStyle]} labelStyle={[{ fontSize: 16 }, p.labelStyle]} />
);
export function Tone({ badge }: { badge: Badge }) {
  const t = useT();
  const { colors, dark } = useTheme();
  const bg = { ok: dark ? "#1E4D2B" : "#D7F2DD", warn: dark ? "#5C4416" : "#FCE6C3", bad: dark ? "#5E1F1F" : "#F9D6D3", info: colors.surfaceVariant }[badge.tone];
  return <Chip compact style={{ backgroundColor: bg, alignSelf: "flex-start" }} textStyle={{ fontSize: 12 }}>{t(badge.text)}</Chip>;
}
export const Stat = ({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) => (
  <Card style={{ flex: 1, minWidth: 150 }} onPress={onPress}><Card.Content style={{ minHeight: 88, justifyContent: "center" }}>
    <Text variant="labelLarge">{label}</Text><Text variant="headlineSmall" style={{ fontWeight: "700" }}>{value}</Text>
  </Card.Content></Card>
);
export const Loading = () => <View style={styles.center}><ActivityIndicator size="large" /></View>;
export function ErrorView({ error, retry }: { error: unknown; retry?: () => void }) {
  const t = useT();
  return <View style={styles.center}><Text style={{ marginBottom: 12 }}>{(error as Error)?.message ?? "Error"}</Text>{retry && <Button mode="outlined" onPress={retry}>{t("retry")}</Button>}</View>;
}
export const Row = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => <View style={[{ flexDirection: "row", gap: 12, flexWrap: "wrap" }, style]}>{children}</View>;
export const styles = StyleSheet.create({ center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 } });
