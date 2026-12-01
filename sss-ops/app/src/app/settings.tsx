import { useState } from "react";
import { SegmentedButtons, Text, TextInput } from "react-native-paper";
import { apiUrl, setApiUrl } from "../lib/config";
import { setTheme, useThemeMode, type ThemeMode } from "../lib/theme";
import { setLang, useLangMode, useT, type LangMode } from "../i18n";
import { BigButton, Screen } from "../components/ui";

export default function Settings() {
  const t = useT();
  const lang = useLangMode(), theme = useThemeMode();
  const [url, setUrl] = useState(apiUrl());
  const [saved, setSaved] = useState(false);
  return (
    <Screen>
      <Text variant="titleSmall">{t("language")}</Text>
      <SegmentedButtons value={lang} onValueChange={(v) => setLang(v as LangMode)} buttons={[{ value: "en", label: "English" }, { value: "te", label: "తెలుగు" }, { value: "both", label: "EN + తె" }]} />
      <Text variant="titleSmall">{t("theme")}</Text>
      <SegmentedButtons value={theme} onValueChange={(v) => setTheme(v as ThemeMode)} buttons={[{ value: "system", label: t("system") }, { value: "light", label: t("light") }, { value: "dark", label: t("dark") }]} />
      <TextInput mode="outlined" label={t("apiUrl")} value={url} onChangeText={(s) => { setUrl(s); setSaved(false); }} autoCapitalize="none" keyboardType="url" />
      <BigButton onPress={() => setApiUrl(url).then(() => setSaved(true))} icon={saved ? "check" : undefined}>{t("save")}</BigButton>
    </Screen>
  );
}
