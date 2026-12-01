import { useState } from "react";
import { View } from "react-native";
import { Button, Card, HelperText, IconButton, TextInput } from "react-native-paper";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { api } from "../../lib/api";
import { useT } from "../../i18n";
import { DateField, Select, useRefOptions } from "../../components/Fields";
import { BigButton, Screen } from "../../components/ui";

const CATS = ["RAILS", "SLEEPERS", "FASTENINGS", "OHE", "SIGNALLING", "OTHER"];
type Item = { category: string; description: string; unit: string; qtyOrdered: string; rate: string };
const blank = (): Item => ({ category: "RAILS", description: "", unit: "", qtyOrdered: "", rate: "" });

export default function NewPo() {
  const t = useT();
  const qc = useQueryClient();
  const params = useLocalSearchParams<{ projectId?: string }>();
  const projects = useRefOptions("projects"), vendors = useRefOptions("vendors");
  const [v, setV] = useState({ poNo: "", projectId: params.projectId ?? "", vendorId: "", advancePaid: "", expectedOn: null as string | null });
  const [items, setItems] = useState<Item[]>([blank()]);
  const setItem = (i: number, patch: Partial<Item>) => setItems((a) => a.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const m = useMutation({
    mutationFn: () => api<{ id: string }>("/purchase-orders", { body: { ...v, status: "ISSUED", advancePaid: Number(v.advancePaid || 0), expectedOn: v.expectedOn || undefined,
      items: items.map((i) => ({ ...i, qtyOrdered: Number(i.qtyOrdered), rate: Number(i.rate) })) } }),
    onSuccess: (po) => { qc.invalidateQueries({ queryKey: ["purchaseOrders"] }); router.replace(`/po/${po.id}`); },
  });
  return (
    <Screen>
      <TextInput mode="outlined" label={`${t("poNo")} *`} value={v.poNo} onChangeText={(poNo) => setV({ ...v, poNo })} />
      <Select label={`${t("project")} *`} value={v.projectId} options={projects.data ?? []} onChange={(projectId) => setV({ ...v, projectId })} />
      <Select label={`${t("vendor")} *`} value={v.vendorId} options={vendors.data ?? []} onChange={(vendorId) => setV({ ...v, vendorId })} />
      <TextInput mode="outlined" label={t("advancePaid")} value={v.advancePaid} onChangeText={(advancePaid) => setV({ ...v, advancePaid })} keyboardType="decimal-pad" left={<TextInput.Affix text="₹" />} />
      <DateField label={t("expectedOn")} value={v.expectedOn} onChange={(expectedOn) => setV({ ...v, expectedOn })} />
      {items.map((it, i) => (
        <Card key={i}><Card.Content style={{ gap: 8 }}>
          <Select label={t("category")} value={it.category} options={CATS.map((c) => ({ value: c, label: t(c) }))} onChange={(category) => setItem(i, { category })} />
          <TextInput mode="outlined" label={t("description")} value={it.description} onChangeText={(description) => setItem(i, { description })} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput mode="outlined" label={t("unit")} value={it.unit} onChangeText={(unit) => setItem(i, { unit })} style={{ flex: 1 }} />
            <TextInput mode="outlined" label={t("qtyOrdered")} value={it.qtyOrdered} onChangeText={(qtyOrdered) => setItem(i, { qtyOrdered })} keyboardType="decimal-pad" style={{ flex: 1 }} />
            <TextInput mode="outlined" label={t("rate")} value={it.rate} onChangeText={(rate) => setItem(i, { rate })} keyboardType="decimal-pad" style={{ flex: 1 }} />
          </View>
          {items.length > 1 && <IconButton icon="delete" onPress={() => setItems((a) => a.filter((_, j) => j !== i))} />}
        </Card.Content></Card>
      ))}
      <Button icon="plus" onPress={() => setItems((a) => [...a, blank()])}>{t("add")} {t("item")}</Button>
      {m.error && <HelperText type="error">{(m.error as Error).message}</HelperText>}
      <BigButton loading={m.isPending} disabled={!v.poNo || !v.projectId || !v.vendorId || items.some((i) => !i.description || !i.unit || !i.qtyOrdered || !i.rate)} onPress={() => m.mutate()}>{t("save")}</BigButton>
    </Screen>
  );
}
