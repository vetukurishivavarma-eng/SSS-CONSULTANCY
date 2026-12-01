import { useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Button, HelperText, Text, TextInput, useTheme } from "react-native-paper";
import { router } from "expo-router";
import { useAuth } from "../lib/auth";
import { useT } from "../i18n";
import { BigButton } from "../components/ui";

export default function Login() {
  const t = useT();
  const { colors } = useTheme();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setErr(null);
    try { await signIn(email, password); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center", padding: 24 }}>
      <View style={{ gap: 16 }}>
        <Text variant="displaySmall" style={{ fontWeight: "800", color: colors.primary }}>{t("appName")}</Text>
        <Text variant="bodyMedium">Sahasra Siva Sai Consultancy Pvt Ltd</Text>
        <TextInput mode="outlined" label={t("email")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <TextInput mode="outlined" label={t("password")} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" onSubmitEditing={go} />
        {err && <HelperText type="error">{err}</HelperText>}
        <BigButton onPress={go} loading={busy} disabled={!email || !password}>{t("login")}</BigButton>
        <Button onPress={() => router.push("/settings")}>{t("settings")}</Button>
      </View>
    </KeyboardAvoidingView>
  );
}
