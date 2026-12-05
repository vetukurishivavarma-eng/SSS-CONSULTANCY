import { useEffect, useState, type ReactNode } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { ActivityIndicator, Button, Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { F, TAP, useAppTheme } from "../lib/theme";
import { useT } from "../i18n";
import type { Badge } from "../lib/resources";

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

export const Screen = ({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: ViewStyle }) => {
  const { colors } = useAppTheme();
  const s = [{ flex: 1, backgroundColor: colors.background }, style];
  return scroll ? <ScrollView style={s} contentContainerStyle={{ padding: 16, paddingBottom: 112, gap: 14 }} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={s}>{children}</View>;
};

export const BigButton = (p: React.ComponentProps<typeof Button>) => (
  <Button mode="contained" {...p} style={[{ borderRadius: 14 }, p.style]} contentStyle={[{ minHeight: TAP }, p.contentStyle]} labelStyle={[{ fontSize: 16, fontFamily: F.semibold, letterSpacing: 0.2 }, p.labelStyle]} />
);

/** Status pill: tinted background, coloured dot, short label. */
export function Tone({ badge }: { badge: Badge }) {
  const t = useT();
  const { x } = useAppTheme();
  const [fg, bg] = { ok: [x.ok, x.okBg], warn: [x.warn, x.warnBg], bad: [x.bad, x.badBg], info: [x.info, x.infoBg] }[badge.tone];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: "flex-start" }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <Text style={{ color: fg, fontSize: 12, fontFamily: F.semibold }} numberOfLines={1}>{t(badge.text)}</Text>
    </View>
  );
}

/** White card with hairline border; pressable when onPress is given. */
export function Panel({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  const { colors, x } = useAppTheme();
  const base: ViewStyle = { backgroundColor: x.card, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.outlineVariant, overflow: "hidden" };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return <Pressable onPress={onPress} android_ripple={{ color: colors.surfaceVariant }} style={({ pressed }) => [base, pressed && { opacity: 0.85 }, style]}>{children}</Pressable>;
}

export const Stat = ({ label, value, onPress, icon }: { label: string; value: string; onPress?: () => void; icon?: IconName }) => {
  const { x } = useAppTheme();
  return (
    <Panel onPress={onPress} style={{ flex: 1, minWidth: 150 }}>
      <View style={{ padding: 16, gap: 8, minHeight: 92 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {icon && <MaterialCommunityIcons name={icon} size={16} color={x.muted} />}
          <Text style={{ color: x.muted, fontSize: 12, fontFamily: F.semibold, letterSpacing: 0.6, textTransform: "uppercase" }} numberOfLines={2}>{label}</Text>
        </View>
        <Text style={{ fontFamily: F.headBold, fontSize: 22, color: x.ink }} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      </View>
    </Panel>
  );
};

export function IconTile({ icon, tone = "info", size = 44 }: { icon: IconName; tone?: Badge["tone"] | "accent"; size?: number }) {
  const { x } = useAppTheme();
  const [fg, bg] = tone === "accent" ? [x.saffronInk, x.warnBg] : { ok: [x.ok, x.okBg], warn: [x.warn, x.warnBg], bad: [x.bad, x.badBg], info: [x.info, x.infoBg] }[tone];
  return <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name={icon} size={size * 0.5} color={fg} /></View>;
}

/** One list row: icon tile, title + subtitle, amount/badge on the right. */
export function ListRow({ icon, tone, title, subtitle, amount, badge, onPress, right }: {
  icon?: IconName; tone?: Badge["tone"] | "accent"; title: string; subtitle?: string; amount?: string; badge?: Badge | null; onPress?: () => void; right?: ReactNode;
}) {
  const { x } = useAppTheme();
  return (
    <Pressable onPress={onPress} android_ripple={{ color: x.line }} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14, minHeight: 72 }, pressed && { opacity: 0.8 }]}>
      {icon && <IconTile icon={icon} tone={tone} />}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 15.5, color: x.ink }} numberOfLines={2}>{title}</Text>
        {!!subtitle && <Text style={{ color: x.muted, fontSize: 13 }} numberOfLines={2}>{subtitle}</Text>}
      </View>
      {(amount || badge || right) && (
        <View style={{ alignItems: "flex-end", gap: 6, maxWidth: "42%" }}>
          {!!amount && <Text style={{ fontFamily: F.headBold, fontSize: 15, color: x.ink }} numberOfLines={1}>{amount}</Text>}
          {badge && <Tone badge={badge} />}
          {right}
        </View>
      )}
    </Pressable>
  );
}

export const Divider = () => { const { colors } = useAppTheme(); return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.outlineVariant, marginLeft: 74 }} />; };

export function SectionHeader({ title, count, action, onAction }: { title: string; count?: number; action?: string; onAction?: () => void }) {
  const { x } = useAppTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8, marginBottom: 2, paddingHorizontal: 4 }}>
      <Text style={{ fontFamily: F.head, fontSize: 17, color: x.ink, flex: 1 }}>{title}{count != null ? <Text style={{ color: x.muted, fontFamily: F.medium }}>{`  ${count}`}</Text> : null}</Text>
      {action && <Pressable onPress={onAction} hitSlop={12}><Text style={{ color: x.saffronInk, fontFamily: F.semibold, fontSize: 14 }}>{action}</Text></Pressable>}
    </View>
  );
}

export function EmptyState({ icon = "check-circle-outline", title, hint }: { icon?: IconName; title: string; hint?: string }) {
  const { x } = useAppTheme();
  return (
    <View style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 24, gap: 8 }}>
      <MaterialCommunityIcons name={icon} size={30} color={x.muted} />
      <Text style={{ fontFamily: F.semibold, color: x.ink, textAlign: "center" }}>{title}</Text>
      {!!hint && <Text style={{ color: x.muted, fontSize: 13, textAlign: "center" }}>{hint}</Text>}
    </View>
  );
}

/** Spinner; after 3 s explains the free server is waking up (Render sleeps after 15 min idle, ~1 min to start). */
export function Loading() {
  const { colors, x } = useAppTheme();
  const t = useT();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const id = setTimeout(() => setSlow(true), 3000); return () => clearTimeout(id); }, []);
  return (
    <View style={[styles.center, { backgroundColor: colors.background, gap: 18 }]}>
      {slow && <Image source={require("../../assets/logo-512.png")} style={{ width: 72, height: 72, borderRadius: 18 }} />}
      <ActivityIndicator size="large" color={colors.secondary} />
      {slow && <View style={{ alignItems: "center", gap: 6, maxWidth: 280 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 16, color: x.ink, textAlign: "center" }}>{t("waking")}</Text>
        <Text style={{ color: x.muted, fontSize: 13, textAlign: "center" }}>{t("wakingHint")}</Text>
      </View>}
    </View>
  );
}
export function ErrorView({ error, retry }: { error: unknown; retry?: () => void }) {
  const t = useT();
  const { colors } = useAppTheme();
  return (
    <View style={[styles.center, { backgroundColor: colors.background }]}>
      <EmptyState icon="cloud-off-outline" title={(error as Error)?.message ?? "Error"} />
      {retry && <Button mode="outlined" onPress={retry} style={{ borderRadius: 12 }}>{t("retry")}</Button>}
    </View>
  );
}
export const Row = ({ children, style }: { children: ReactNode; style?: ViewStyle }) => <View style={[{ flexDirection: "row", gap: 12, flexWrap: "wrap" }, style]}>{children}</View>;
export const styles = StyleSheet.create({ center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 } });
