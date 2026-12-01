import { useState } from "react";
import { Alert, View } from "react-native";
import { Button, Card, Dialog, Divider, List, Portal, Text, TextInput } from "react-native-paper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { api, authHeader } from "../../lib/api";
import { apiUrl } from "../../lib/config";
import { useAuth } from "../../lib/auth";
import { inr, lakh } from "../../lib/format";
import { useT } from "../../i18n";
import { BigButton, ErrorView, Loading, Row, Screen, Stat } from "../../components/ui";

async function openPdf(id: string, number: string) {
  const dest = new File(Paths.cache, `${number.replace(/\//g, "-")}.pdf`);
  if (dest.exists) dest.delete();
  const f = await File.downloadFileAsync(`${apiUrl()}/invoices/${id}/pdf`, dest, { headers: authHeader() as Record<string, string> });
  await Sharing.shareAsync(f.uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
}

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const qc = useQueryClient();
  const { can } = useAuth();
  const [receipt, setReceipt] = useState<{ id: string; max: number } | null>(null);
  const [amt, setAmt] = useState("");
  const project = useQuery({ queryKey: ["projects", id], queryFn: () => api(`/projects/${id}`) });
  const billing = useQuery({ queryKey: ["projects", id, "billing"], enabled: can("ACCOUNTS"), queryFn: () => api(`/projects/${id}/billing`) });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["projects"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); };
  const invoice = useMutation({ mutationFn: (mid: string) => api(`/milestones/${mid}/invoice`, { body: {} }), onSuccess: refresh, onError: (e) => Alert.alert((e as Error).message) });
  const receive = useMutation({ mutationFn: ({ mid, amount }: { mid: string; amount: number }) => api(`/milestones/${mid}/receipt`, { body: { amount } }),
    onSuccess: () => { setReceipt(null); refresh(); }, onError: (e) => Alert.alert((e as Error).message) });
  if (project.isLoading) return <Loading />;
  if (project.error) return <ErrorView error={project.error} retry={() => { project.refetch(); }} />;
  const p = project.data, s = billing.data?.summary;
  const go = (path: string) => router.push(`${path}?projectId=${id}` as any);
  return (
    <Screen>
      <Text variant="headlineSmall" style={{ fontWeight: "700" }}>{p.code} · {p.name}</Text>
      <Text>{p.client}{p.location ? ` · ${p.location}` : ""} · {lakh(p.value)}</Text>
      <Row>
        <Button mode="outlined" icon="stamper" onPress={() => go("/r/approvals")}>{t("approvals")}</Button>
        <Button mode="outlined" icon="truck-delivery" onPress={() => go("/r/purchaseOrders")}>{t("purchaseOrders")}</Button>
        <Button mode="outlined" icon="folder" onPress={() => go("/r/documents")}>{t("documents")}</Button>
        {can() && <Button mode="outlined" icon="pencil" onPress={() => router.push(`/r/projects/${id}`)}>{t("edit")}</Button>}
      </Row>
      {s && (
        <>
          <Row><Stat label={t("contract")} value={lakh(s.contract)} /><Stat label={t("invoiced")} value={lakh(s.invoiced)} /></Row>
          <Row><Stat label={t("received")} value={lakh(s.received)} /><Stat label={t("pending")} value={lakh(s.receivable)} /></Row>
          <Card><Card.Title title={t("milestones")} />
            {billing.data.project.milestones.map((m: any) => {
              const total = Number(m.amount) + Number(m.gst);
              const canInvoice = Number(m.invoiced) < total - 0.01;
              const owed = Number(m.invoiced) - Number(m.received);
              return (
                <View key={m.id}>
                  <Divider />
                  <List.Item title={`${m.seq}. ${m.name} · ${Number(m.percent)}%`} description={`${inr(m.amount)} + GST ${inr(m.gst)}\n${t("invoiced")} ${inr(m.invoiced)} · ${t("received")} ${inr(m.received)}`} descriptionNumberOfLines={3} />
                  <Row style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
                    {canInvoice && <Button mode="contained-tonal" loading={invoice.isPending && invoice.variables === m.id} onPress={() => invoice.mutate(m.id)}>{t("createInvoice")}</Button>}
                    {owed > 0.01 && <Button mode="contained-tonal" onPress={() => { setAmt(owed.toFixed(2)); setReceipt({ id: m.id, max: owed }); }}>{t("recordReceipt")}</Button>}
                    {m.invoices.map((i: any) => <Button key={i.id} icon="file-pdf-box" onPress={() => openPdf(i.id, i.number).catch((e) => Alert.alert(e.message))}>{i.number}</Button>)}
                  </Row>
                </View>
              );
            })}
          </Card>
        </>
      )}
      <Portal>
        <Dialog visible={!!receipt} onDismiss={() => setReceipt(null)}>
          <Dialog.Title>{t("recordReceipt")}</Dialog.Title>
          <Dialog.Content><TextInput mode="outlined" label={t("amount")} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" left={<TextInput.Affix text="₹" />} /></Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setReceipt(null)}>{t("cancel")}</Button>
            <BigButton loading={receive.isPending} onPress={() => receipt && receive.mutate({ mid: receipt.id, amount: Number(amt) })}>{t("save")}</BigButton>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}
