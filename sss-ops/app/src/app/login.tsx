import { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { HelperText, Text, TextInput } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuth } from "../lib/auth";
import { F, useAppTheme } from "../lib/theme";
import { useT } from "../i18n";
import { BigButton } from "../components/ui";

export default function Login() {
  const t = useT();
  const { colors, x } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setErr(null);
    try { await signIn(email, password); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const input = { backgroundColor: x.card };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: x.hero, paddingTop: insets.top + 40, paddingHorizontal: 24, paddingBottom: 72, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Image source={require("../../assets/logo-512.png")} style={{ width: 60, height: 60, borderRadius: 16, borderWidth: 1, borderColor: "rgba(247,245,240,0.18)" }} />
            <Pressable onPress={() => router.push("/settings")} hitSlop={12} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(247,245,240,0.12)", alignItems: "center", justifyContent: "center" }}>
              <MaterialCommunityIcons name="cog-outline" size={22} color={x.heroText} />
            </Pressable>
          </View>
          <Text style={{ color: x.heroText, fontFamily: F.headBold, fontSize: 36, marginTop: 28, letterSpacing: -0.5 }}>{t("appName")}</Text>
          <Text style={{ color: x.heroMuted, fontSize: 14, marginTop: 6, lineHeight: 20 }}>Sahasra Siva Sai Consultancy Pvt Ltd{"\n"}Railway sidings · Track · OHE · Approvals</Text>
        </View>

        <View style={{ marginHorizontal: 16, marginTop: -44, backgroundColor: x.card, borderRadius: 24, padding: 20, gap: 14, borderWidth: 1, borderColor: colors.outlineVariant }}>
          <View style={{ gap: 4 }}>
            <Text style={{ fontFamily: F.head, fontSize: 20, color: x.ink }}>{t("welcome")}</Text>
            <Text style={{ color: x.muted, fontSize: 13 }}>{t("signInHint")}</Text>
          </View>
          <TextInput mode="outlined" label={t("email")} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email"
            left={<TextInput.Icon icon="email-outline" color={x.muted} />} style={input} outlineStyle={{ borderRadius: 14 }} />
          <TextInput mode="outlined" label={t("password")} value={password} onChangeText={setPassword} secureTextEntry={!show} autoComplete="password" onSubmitEditing={go}
            left={<TextInput.Icon icon="lock-outline" color={x.muted} />} right={<TextInput.Icon icon={show ? "eye-off-outline" : "eye-outline"} onPress={() => setShow(!show)} color={x.muted} />}
            style={input} outlineStyle={{ borderRadius: 14 }} />
          {err && <HelperText type="error" style={{ marginTop: -6 }}>{err}</HelperText>}
          <BigButton onPress={go} loading={busy} disabled={!email || !password || busy} style={{ marginTop: 4 }}>{t("login")}</BigButton>
        </View>
        <View style={{ flex: 1 }} />
        <Text style={{ textAlign: "center", color: x.muted, fontSize: 12, padding: 24, paddingBottom: insets.bottom + 16 }}>Internal app · authorised staff only</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
