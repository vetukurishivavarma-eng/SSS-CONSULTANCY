import { useState } from "react";
import { HelperText, SegmentedButtons, Text, TextInput } from "react-native-paper";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { apiUrl, setApiUrl } from "../lib/config";
import { setTheme, useThemeMode, type ThemeMode } from "../lib/theme";
import { setLang, useLangMode, useT, type LangMode } from "../i18n";
import { BigButton, Panel, Screen, SectionHeader } from "../components/ui";

function ChangePassword() {
  const t = useT();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setMsg(null);
    try { await api("/me/password", { body: { current, next } }); setCurrent(""); setNext(""); setMsg({ ok: true, text: t("passwordChanged") }); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    finally { setBusy(false); }
  };
  return (
    <Panel style={{ padding: 16, gap: 12 }}>
      <TextInput mode="outlined" label={t("currentPassword")} value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" />
      <TextInput mode="outlined" label={t("newPassword")} value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" />
      {msg && <HelperText type={msg.ok ? "info" : "error"}>{msg.text}</HelperText>}
      <BigButton onPress={save} loading={busy} disabled={!current || next.length < 8 || busy}>{t("changePassword")}</BigButton>
    </Panel>
  );
}

export default function Settings() {
  const t = useT();
  const { user } = useAuth();
  const lang = useLangMode(), theme = useThemeMode();
  const [url, setUrl] = useState(apiUrl());
  const [saved, setSaved] = useState(false);
  return (
    <Screen>
      <SectionHeader title={t("language")} />
      <SegmentedButtons value={lang} onValueChange={(v) => setLang(v as LangMode)} buttons={[{ value: "en", label: "English" }, { value: "te", label: "తెలుగు" }, { value: "both", label: "EN + తె" }]} />
      <SectionHeader title={t("theme")} />
      <SegmentedButtons value={theme} onValueChange={(v) => setTheme(v as ThemeMode)} buttons={[{ value: "system", label: t("system") }, { value: "light", label: t("light") }, { value: "dark", label: t("dark") }]} />
      {user && <><SectionHeader title={t("changePassword")} /><ChangePassword /></>}
      <SectionHeader title={t("apiUrl")} />
      <TextInput mode="outlined" label={t("apiUrl")} value={url} onChangeText={(s) => { setUrl(s); setSaved(false); }} autoCapitalize="none" keyboardType="url" />
      <BigButton mode="contained-tonal" onPress={() => setApiUrl(url).then(() => setSaved(true))} icon={saved ? "check" : undefined}>{t("save")}</BigButton>
      <Text style={{ textAlign: "center", opacity: 0.6, fontSize: 12 }}>SSS Ops</Text>
    </Screen>
  );
}
