import { useState } from "react";
import { Alert } from "react-native";
import { Button, Card, Dialog, List, Portal, ProgressBar, Text, TextInput } from "react-native-paper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { date, inr } from "../../lib/format";
import { useT } from "../../i18n";
import { BigButton, ErrorView, Loading, Row, Screen, Stat, Tone } from "../../components/ui";

export default function PoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const qc = useQueryClient();
  const { can } = useAuth();
  const [item, setItem] = useState<any>(null);
  const [qty, setQty] = useState("");
  const q = useQuery({ queryKey: ["purchaseOrders", id], queryFn: () => api(`/purchase-orders/${id}`) });
  const deliver = useMutation({ mutationFn: () => api(`/po-items/${item.id}/delivery`, { body: { qty: Number(qty) } }),
    onSuccess: () => { setItem(null); qc.invalidateQueries({ queryKey: ["purchaseOrders"] }); }, onError: (e) => Alert.alert((e as Error).message) });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorView error={q.error} retry={() => { q.refetch(); }} />;
  const po = q.data, s = po.summary;
  return (
    <Screen>
      <Text variant="headlineSmall" style={{ fontWeight: "700" }}>{po.poNo}</Text>
      <Text>{po.vendor.name} · {po.project.code} · {date(po.date)}</Text>
      <Tone badge={{ text: po.status, tone: po.status === "DELIVERED" ? "ok" : "warn" }} />
      <Row><Stat label={t("value")} value={inr(s.ordered)} /><Stat label={t("delivered")} value={inr(s.delivered)} /></Row>
      <Row><Stat label={t("advancePaid")} value={inr(s.advance)} /><Stat label={t("advanceUnadjusted")} value={inr(s.advanceUnadjusted)} /></Row>
      <ProgressBar progress={s.deliveryPct / 100} style={{ height: 10, borderRadius: 5 }} />
      <Card><Card.Title title={t("items")} />
        {po.items.map((i: any) => (
          <List.Item key={i.id} title={`${t(i.category)} · ${i.description}`} description={`${Number(i.qtyDelivered)} / ${Number(i.qtyOrdered)} ${i.unit} @ ${inr(i.rate)}`} style={{ minHeight: 72 }}
            right={() => can("ENGINEER") && Number(i.qtyDelivered) < Number(i.qtyOrdered) ? <Button mode="contained-tonal" onPress={() => { setQty(""); setItem(i); }}>{t("addDelivery")}</Button> : null} />
        ))}
      </Card>
      <Portal>
        <Dialog visible={!!item} onDismiss={() => setItem(null)}>
          <Dialog.Title>{t("addDelivery")}</Dialog.Title>
          <Dialog.Content><TextInput mode="outlined" label={`${t("qty")} (${item?.unit ?? ""})`} value={qty} onChangeText={setQty} keyboardType="decimal-pad" /></Dialog.Content>
          <Dialog.Actions><Button onPress={() => setItem(null)}>{t("cancel")}</Button><BigButton loading={deliver.isPending} disabled={!Number(qty)} onPress={() => deliver.mutate()}>{t("save")}</BigButton></Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}
