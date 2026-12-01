import { useEffect, useState } from "react";
import { Image, Linking, View } from "react-native";
import { Card, List, Text } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { api } from "../../lib/api";
import { date } from "../../lib/format";
import { useT } from "../../i18n";
import { ErrorView, Loading, Screen } from "../../components/ui";

function Photo({ p }: { p: any }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { api<{ url: string }>(`/files/url?key=${encodeURIComponent(p.fileKey)}`).then((r) => setUrl(r.url)).catch(() => {}); }, [p.fileKey]);
  return (
    <View style={{ gap: 4 }}>
      {url ? <Image source={{ uri: url }} style={{ width: "100%", aspectRatio: 4 / 3, borderRadius: 8 }} /> : <View style={{ height: 120 }} />}
      {p.lat != null && <Text onPress={() => Linking.openURL(`geo:${p.lat},${p.lng}?q=${p.lat},${p.lng}`)}>📍 {p.lat.toFixed(5)}, {p.lng.toFixed(5)}</Text>}
    </View>
  );
}

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const q = useQuery({ queryKey: ["siteReports", id], queryFn: () => api(`/site-reports/${id}`) });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorView error={q.error} retry={() => { q.refetch(); }} />;
  const r = q.data;
  return (
    <Screen>
      <Text variant="headlineSmall" style={{ fontWeight: "700" }}>{r.project.code} · {date(r.date)}</Text>
      <Text>{t("manpower")}: {r.manpower}</Text>
      <Card><Card.Title title={t("workDone")} />{(r.work as any[]).map((w, i) => <List.Item key={i} title={w.item} description={`${w.qty} ${w.unit}`} />)}</Card>
      {r.issues && <Card><Card.Title title={t("issues")} /><Card.Content><Text>{r.issues}</Text></Card.Content></Card>}
      {r.photos.map((p: any) => <Photo key={p.id} p={p} />)}
    </Screen>
  );
}
