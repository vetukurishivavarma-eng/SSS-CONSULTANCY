import { useState } from "react";
import { HelperText, Text, TextInput } from "react-native-paper";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { api } from "../../lib/api";
import { useT } from "../../i18n";
import { BigButton, Screen } from "../../components/ui";

export default function Award() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const qc = useQueryClient();
  const [v, setV] = useState({ code: "", name: "", location: "" });
  const m = useMutation({
    mutationFn: () => api<{ id: string }>(`/quotations/${id}/award`, { body: { code: v.code, name: v.name, location: v.location || undefined } }),
    onSuccess: (p) => { qc.invalidateQueries(); router.replace(`/project/${p.id}`); },
  });
  return (
    <Screen>
      <Text variant="titleMedium">{t("awardTitle")}</Text>
      <TextInput mode="outlined" label={`${t("code")} *`} value={v.code} onChangeText={(code) => setV({ ...v, code })} autoCapitalize="characters" />
      <TextInput mode="outlined" label={`${t("name")} *`} value={v.name} onChangeText={(name) => setV({ ...v, name })} />
      <TextInput mode="outlined" label={t("location")} value={v.location} onChangeText={(location) => setV({ ...v, location })} />
      {m.error && <HelperText type="error">{(m.error as Error).message}</HelperText>}
      <BigButton disabled={!v.code || !v.name} loading={m.isPending} onPress={() => m.mutate()}>{t("award")}</BigButton>
    </Screen>
  );
}
