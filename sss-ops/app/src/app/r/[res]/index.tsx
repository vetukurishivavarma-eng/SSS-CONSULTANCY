import { Alert } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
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
  ) : undefined;
  return (<><Stack.Screen options={{ title: t(resources[res].title) }} /><ResourceList res={res} params={params} header={header} /></>);
}
