import { Alert } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { SegmentedButtons } from "react-native-paper";
import { useQueryClient } from "@tanstack/react-query";
import { ResourceList } from "../../../components/ResourceList";
import { BigButton } from "../../../components/ui";
import { resources } from "../../../lib/resources";
import { api } from "../../../lib/api";
import { useAuth } from "../../../lib/auth";
import { useT } from "../../../i18n";

export default function ListScreen() {
  const { res, ...params } = useLocalSearchParams<Record<string, string>>();
  const t = useT();
  const qc = useQueryClient();
  const { can } = useAuth();
  if (!resources[res]) return null;
  const header = res === "compliance" && can("ACCOUNTS") ? (
    <BigButton mode="contained-tonal" icon="calendar-plus" onPress={() => api("/compliance/standard-calendar", { body: {} })
      .then(() => qc.invalidateQueries({ queryKey: ["compliance"] })).catch((e) => Alert.alert(e.message))}>{t("addStandard")}</BigButton>
  ) : res === "enquiries" ? (
    <SegmentedButtons value={params.archived === "1" ? "1" : "0"} onValueChange={(v) => router.setParams({ archived: v === "1" ? "1" : "" })}
      buttons={[{ value: "0", label: t("inbox"), icon: "inbox" }, { value: "1", label: t("archived"), icon: "archive-outline" }]} />
  ) : undefined;
  return (<><Stack.Screen options={{ title: t(resources[res].title) }} /><ResourceList res={res} params={params} header={header} /></>);
}
