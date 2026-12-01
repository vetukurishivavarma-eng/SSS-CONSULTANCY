import { ScrollView } from "react-native";
import { List, useTheme } from "react-native-paper";
import { router } from "expo-router";
import { useAuth } from "../../lib/auth";
import type { Role } from "../../lib/api";
import { useT, type TKey } from "../../i18n";

const items: [TKey, string, string, Role[]][] = [
  ["quotations", "file-document-edit", "/r/quotations", ["ACCOUNTS"]],
  ["projects", "railroad-light", "/r/projects", ["ENGINEER", "ACCOUNTS"]],
  ["approvals", "stamper", "/r/approvals", ["ENGINEER", "ACCOUNTS"]],
  ["purchaseOrders", "truck-delivery", "/r/purchaseOrders", ["ENGINEER", "ACCOUNTS"]],
  ["vendors", "store", "/r/vendors", ["ENGINEER", "ACCOUNTS"]],
  ["ledger", "book-open-variant", "/ledger-summary", ["ACCOUNTS"]],
  ["promoters", "account-tie", "/r/promoters", ["ACCOUNTS"]],
  ["compliance", "calendar-check", "/r/compliance", ["ACCOUNTS"]],
  ["documents", "folder-lock", "/r/documents", ["ENGINEER", "ACCOUNTS"]],
  ["auditLog", "history", "/audit", []],
  ["settings", "cog", "/settings", ["ENGINEER", "ACCOUNTS"]],
];
export default function More() {
  const t = useT();
  const { colors } = useTheme();
  const { can, signOut } = useAuth();
  return (
    <ScrollView style={{ backgroundColor: colors.background }}>
      {items.filter(([, , , r]) => can(...r)).map(([k, icon, href]) => (
        <List.Item key={k} title={t(k)} left={(p) => <List.Icon {...p} icon={icon} />} onPress={() => router.push(href as any)} style={{ minHeight: 64, justifyContent: "center" }} />
      ))}
      <List.Item title={t("logout")} left={(p) => <List.Icon {...p} icon="logout" />} onPress={signOut} style={{ minHeight: 64 }} />
    </ScrollView>
  );
}
