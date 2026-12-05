import { useState } from "react";
import { View } from "react-native";
import { Button, Chip, HelperText, Menu, Text, TextInput, TouchableRipple, useTheme } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { api, upload, type Page } from "../lib/api";
import { cacheGet, cacheSet } from "../lib/db";
import { isoDay } from "../lib/format";
import { resources, type Field } from "../lib/resources";
import { TAP } from "../lib/theme";
import { useT } from "../i18n";
import { CameraSheet } from "./CameraSheet";

type P = { field: Field; value: any; onChange: (v: any) => void; error?: string; editing?: boolean };

export function useRefOptions(res?: string) {
  return useQuery({
    queryKey: ["ref", res], enabled: !!res, staleTime: 60_000,
    queryFn: async () => {
      const r = resources[res!];
      try {
        const p = await api<Page<any>>(`${r.path}?pageSize=100`);
        const opts = p.items.map((i) => ({ value: i.id as string, label: r.primary(i) }));
        await cacheSet(`ref:${res}`, opts);
        return opts;
      } catch (e) { const c = await cacheGet<{ value: string; label: string }[]>(`ref:${res}`); if (c) return c; throw e; }
    },
  });
}

export function Select({ label, value, options, onChange, error }: { label: string; value: any; options: { value: string; label: string }[]; onChange: (v: string) => void; error?: string }) {
  const [open, setOpen] = useState(false);
  const { colors } = useTheme();
  const current = options.find((o) => o.value === value)?.label;
  return (
    <View>
      <Menu visible={open} onDismiss={() => setOpen(false)} anchor={
        <TouchableRipple onPress={() => setOpen(true)} style={{ minHeight: TAP, borderWidth: 1, borderColor: error ? colors.error : colors.outline, borderRadius: 4, paddingHorizontal: 14, justifyContent: "center" }}>
          <View><Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>{label}</Text><Text variant="bodyLarge">{current ?? "—"}</Text></View>
        </TouchableRipple>}>
        {options.map((o) => <Menu.Item key={o.value} title={o.label} onPress={() => { onChange(o.value); setOpen(false); }} style={{ minHeight: TAP }} />)}
      </Menu>
      {!!error && <HelperText type="error">{error}</HelperText>}
    </View>
  );
}

export function DateField({ label, value, onChange, error }: { label: string; value: any; onChange: (v: string | null) => void; error?: string }) {
  const v = value ? String(value).slice(0, 10) : "";
  const bad = !!v && !/^\d{4}-\d{2}-\d{2}$/.test(v);
  return (
    <View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <TextInput mode="outlined" label={`${label} (YYYY-MM-DD)`} value={v} onChangeText={(s) => onChange(s || null)} keyboardType="numbers-and-punctuation" style={{ flex: 1 }} error={!!error || !!bad} />
        <Chip onPress={() => onChange(isoDay())} style={{ minHeight: 44, justifyContent: "center" }}>Today</Chip>
      </View>
      {(!!error || bad) && <HelperText type="error">{error ?? "YYYY-MM-DD"}</HelperText>}
    </View>
  );
}

export function FileField({ label, value, onChange, kind, error }: { label: string; value: any; onChange: (v: string | null) => void; kind: "receipts" | "documents"; error?: string }) {
  const t = useT();
  const [cam, setCam] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const send = async (uri: string, mime: string) => {
    setBusy(t("loading"));
    try { onChange((await upload(uri, mime, kind)).key); setBusy(null); } catch (e) { setBusy((e as Error).message); }
  };
  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/*"], copyToCacheDirectory: true });
    if (!r.canceled && r.assets[0]) send(r.assets[0].uri, r.assets[0].mimeType ?? "application/pdf");
  };
  return (
    <View style={{ gap: 6 }}>
      <Text variant="labelLarge">{label}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button mode="outlined" icon="camera" onPress={() => setCam(true)} contentStyle={{ minHeight: TAP }} style={{ flex: 1 }}>{t("takePhoto")}</Button>
        <Button mode="outlined" icon="paperclip" onPress={pick} contentStyle={{ minHeight: TAP }} style={{ flex: 1 }}>{t("pickFile")}</Button>
      </View>
      {value ? <Chip icon="check" onClose={() => onChange(null)}>{String(value).split("/").pop()}</Chip> : null}
      {busy && <HelperText type="info">{busy}</HelperText>}
      {!!error && <HelperText type="error">{error}</HelperText>}
      <CameraSheet visible={cam} onClose={() => setCam(false)} onShot={(uri) => send(uri, "image/jpeg")} />
    </View>
  );
}

export function FieldInput({ field: f, value, onChange, error, editing }: P) {
  const t = useT();
  const refs = useRefOptions(f.type === "ref" ? f.ref : undefined);
  const label = t(f.label) + (f.required ? " *" : "");
  switch (f.type) {
    case "select": return <Select label={label} value={value} error={error} onChange={onChange} options={(f.options ?? []).map((o) => ({ value: o, label: t(o) }))} />;
    case "ref": return <Select label={label} value={value} error={error} onChange={onChange} options={refs.data ?? []} />;
    case "date": return <DateField label={label} value={value} onChange={onChange} error={error} />;
    case "file": return <FileField label={label} value={value} onChange={onChange} kind={f.fileKind ?? "documents"} error={error} />;
    default: {
      const numeric = f.type === "money" || f.type === "number";
      const text = f.type === "tags" && Array.isArray(value) ? value.join(", ") : value == null ? "" : String(value);
      return (
        <View>
          <TextInput mode="outlined" label={label} value={text} error={!!error} multiline={f.type === "multiline"} numberOfLines={f.type === "multiline" ? 4 : 1}
            secureTextEntry={f.type === "secret"} placeholder={f.type === "secret" && editing ? "•••• (unchanged)" : undefined}
            keyboardType={numeric ? "decimal-pad" : f.keyboard ?? "default"} autoCapitalize={f.keyboard === "email-address" ? "none" : "sentences"}
            left={f.type === "money" ? <TextInput.Affix text="₹" /> : undefined} style={{ minHeight: TAP }}
            onChangeText={onChange} />
          {!!error && <HelperText type="error">{error}</HelperText>}
        </View>
      );
    }
  }
}
