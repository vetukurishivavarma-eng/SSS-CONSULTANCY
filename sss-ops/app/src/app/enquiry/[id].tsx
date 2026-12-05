import { useEffect } from "react";
import { Linking, View } from "react-native";
import { Text } from "react-native-paper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { api } from "../../lib/api";
import { date, waNumber } from "../../lib/format";
import { F, useAppTheme } from "../../lib/theme";
import { useT } from "../../i18n";
import { BigButton, ErrorView, IconTile, Loading, Panel, Row, Screen, Tone } from "../../components/ui";

export default function EnquiryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { x } = useAppTheme();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["enquiries", id], queryFn: () => api(`/enquiries/${id}`) });
  const refreshLists = () => { qc.invalidateQueries({ queryKey: ["enquiries", "list"] }); qc.invalidateQueries({ queryKey: ["enquiryUnread"] }); };
  useEffect(() => { if (q.data) refreshLists(); }, [q.data?.id]); // opening marks it read on the server
  const archive = useMutation({ mutationFn: (archived: boolean) => api(`/enquiries/${id}/archive`, { body: { archived } }), onSuccess: () => { refreshLists(); router.back(); } });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorView error={q.error} retry={() => { q.refetch(); }} />;
  const e = q.data;
  const greet = `Hello ${e.name}, thank you for contacting Sahasra Siva Sai Consultancy.`;
  const open = (url: string) => Linking.openURL(url).catch(() => {});
  const line = (label: string, value: string) => !!value && (
    <View style={{ gap: 2 }}>
      <Text style={{ color: x.muted, fontSize: 12, fontFamily: F.semibold, letterSpacing: 0.6, textTransform: "uppercase" }}>{label}</Text>
      <Text selectable style={{ color: x.ink, fontSize: 15.5 }}>{value}</Text>
    </View>
  );
  return (
    <Screen>
      <Panel style={{ padding: 16, gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconTile icon="account-outline" tone="accent" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.head, fontSize: 19, color: x.ink }}>{e.name}</Text>
            {!!e.company && <Text style={{ color: x.muted }}>{e.company}</Text>}
          </View>
          {e.archived && <Tone badge={{ text: "archived", tone: "info" }} />}
        </View>
        {line(t("phone"), e.phone)}
        {line(t("email"), e.email)}
        {line(t("date"), date(e.createdAt))}
      </Panel>
      <Panel style={{ padding: 16 }}>
        <Text selectable style={{ color: x.ink, fontSize: 15.5, lineHeight: 23 }}>{e.message}</Text>
      </Panel>
      {!!e.phone && (
        <Row>
          <BigButton icon="whatsapp" buttonColor="#1F7A4D" textColor="#FFFFFF" style={{ flex: 1, minWidth: 150 }}
            onPress={() => open(`https://wa.me/${waNumber(e.phone)}?text=${encodeURIComponent(greet)}`)}>{t("whatsapp")}</BigButton>
          <BigButton icon="phone" mode="contained-tonal" style={{ flex: 1, minWidth: 150 }} onPress={() => open(`tel:+${waNumber(e.phone)}`)}>{t("call")}</BigButton>
        </Row>
      )}
      <BigButton icon="email-outline" mode="contained-tonal"
        onPress={() => open(`mailto:${e.email}?subject=${encodeURIComponent("Your enquiry - Sahasra Siva Sai Consultancy")}&body=${encodeURIComponent(greet + "\n\n")}`)}>{t("email")}</BigButton>
      <BigButton icon={e.archived ? "inbox-arrow-down" : "archive-outline"} mode="outlined" loading={archive.isPending}
        onPress={() => archive.mutate(!e.archived)}>{e.archived ? t("unarchive") : t("archive")}</BigButton>
    </Screen>
  );
}
