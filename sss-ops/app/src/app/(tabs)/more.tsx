import { ScrollView, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useAuth } from "../../lib/auth";
import type { Role } from "../../lib/api";
import { F, useAppTheme } from "../../lib/theme";
import { useT, type TKey } from "../../i18n";
import { Divider, ListRow, Panel, SectionHeader, type IconName } from "../../components/ui";

type Item = [TKey, IconName, string, Role[]];
const groups: [TKey, Item[]][] = [
  ["secWork", [
    ["projects", "railroad-light", "/r/projects", ["ENGINEER", "ACCOUNTS"]],
    ["approvals", "stamper", "/r/approvals", ["ENGINEER", "ACCOUNTS"]],
    ["purchaseOrders", "truck-delivery-outline", "/r/purchaseOrders", ["ENGINEER", "ACCOUNTS"]],
    ["vendors", "storefront-outline", "/r/vendors", ["ENGINEER", "ACCOUNTS"]],
    ["documents", "folder-lock-outline", "/r/documents", ["ENGINEER", "ACCOUNTS"]],
  ]],
  ["secMoney", [
    ["enquiries", "message-text-outline", "/r/enquiries", ["ACCOUNTS"]],
    ["quotations", "file-document-edit-outline", "/r/quotations", ["ACCOUNTS"]],
    ["ledger", "book-open-variant", "/ledger-summary", ["ACCOUNTS"]],
    ["promoters", "account-tie-outline", "/r/promoters", ["ACCOUNTS"]],
    ["compliance", "calendar-check-outline", "/r/compliance", ["ACCOUNTS"]],
  ]],
  ["secApp", [
    ["users", "account-key-outline", "/r/users", []],
    ["auditLog", "history", "/audit", []],
    ["settings", "cog-outline", "/settings", ["ENGINEER", "ACCOUNTS"]],
  ]],
];

export default function More() {
  const t = useT();
  const { colors, x } = useAppTheme();
  const { user, can, signOut } = useAuth();
  const chevron = <MaterialCommunityIcons name="chevron-right" size={22} color={x.muted} />;
  const initials = (user?.name ?? "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}>
      <Panel style={{ backgroundColor: x.hero, borderWidth: 0 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 18 }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: x.saffron, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: F.headBold, fontSize: 19, color: "#14213D" }}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.head, fontSize: 18, color: x.heroText }}>{user?.name}</Text>
            <Text style={{ color: x.heroMuted, fontSize: 13 }} numberOfLines={1}>{user ? t(user.role) : ""}</Text>
          </View>
        </View>
      </Panel>
      {groups.map(([title, items]) => {
        const shown = items.filter(([, , , r]) => can(...r));
        if (!shown.length) return null;
        return (
          <View key={title} style={{ gap: 8 }}>
            <SectionHeader title={t(title)} />
            <Panel>
              {shown.map(([k, icon, href], i) => (
                <View key={k}>{i > 0 && <Divider />}<ListRow icon={icon} title={t(k)} onPress={() => router.push(href as any)} right={chevron} /></View>
              ))}
            </Panel>
          </View>
        );
      })}
      <Panel style={{ marginTop: 10 }}><ListRow icon="logout" tone="bad" title={t("logout")} onPress={signOut} /></Panel>
      <Text style={{ textAlign: "center", color: x.muted, fontSize: 12, marginTop: 8 }}>SSS Ops · Sahasra Siva Sai Consultancy Pvt Ltd</Text>
    </ScrollView>
  );
}
