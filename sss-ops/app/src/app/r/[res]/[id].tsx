import { Alert, Linking, Share, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { ResourceForm } from "../../../components/ResourceForm";
import { BigButton } from "../../../components/ui";
import { resources } from "../../../lib/resources";
import { api } from "../../../lib/api";
import { useAuth } from "../../../lib/auth";
import { useT } from "../../../i18n";

function DocActions({ id }: { id: string }) {
  const t = useT();
  const { can } = useAuth();
  const open = () => api<{ url: string }>(`/documents/${id}/url`).then((r) => Linking.openURL(r.url)).catch((e) => Alert.alert(e.message));
  const share = () => api<{ url: string }>(`/documents/${id}/share`, { body: { days: 7 } }).then((r) => Share.share({ message: r.url })).catch((e) => Alert.alert(e.message));
  return (
    <View style={{ flexDirection: "row", gap: 8, padding: 16, paddingBottom: 0 }}>
      <BigButton mode="contained-tonal" icon="open-in-new" style={{ flex: 1 }} onPress={open}>{t("open")}</BigButton>
      {can("ACCOUNTS") && <BigButton mode="contained-tonal" icon="share-variant" style={{ flex: 1 }} onPress={share}>{t("share")}</BigButton>}
    </View>
  );
}

export default function FormScreen() {
  const { res, id, ...defaults } = useLocalSearchParams<Record<string, string>>();
  const t = useT();
  if (!resources[res]) return null;
  return (
    <>
      <Stack.Screen options={{ title: `${t(resources[res].title)}${id === "new" ? " · " + t("add") : ""}` }} />
      {res === "documents" && id !== "new" && <DocActions id={id} />}
      <ResourceForm res={res} id={id} defaults={defaults} />
    </>
  );
}
