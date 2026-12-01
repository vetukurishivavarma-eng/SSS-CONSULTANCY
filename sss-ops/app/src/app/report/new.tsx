import { useEffect, useState } from "react";
import { Image, View } from "react-native";
import { Button, Card, HelperText, IconButton, Text, TextInput } from "react-native-paper";
import { router } from "expo-router";
import * as Location from "expo-location";
import { enqueueReport, type QueuedPhoto } from "../../lib/sync";
import { isoDay } from "../../lib/format";
import { useT } from "../../i18n";
import { DateField, Select, useRefOptions } from "../../components/Fields";
import { CameraSheet } from "../../components/CameraSheet";
import { BigButton, Screen } from "../../components/ui";

type Work = { item: string; qty: string; unit: string };
type Pos = { lat: number; lng: number } | null;

async function locate(): Promise<Pos> {
  try {
    if (!(await Location.requestForegroundPermissionsAsync()).granted) return null;
    const last = await Location.getLastKnownPositionAsync();
    const p = (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), new Promise<null>((r) => setTimeout(() => r(null), 15000))])) ?? last;
    return p ? { lat: p.coords.latitude, lng: p.coords.longitude } : null;
  } catch { return null; }
}

export default function NewReport() {
  const t = useT();
  const projects = useRefOptions("projects");
  const [projectId, setProjectId] = useState("");
  const [day, setDay] = useState<string | null>(isoDay());
  const [work, setWork] = useState<Work[]>([{ item: "", qty: "", unit: "" }]);
  const [manpower, setManpower] = useState("");
  const [issues, setIssues] = useState("");
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
  const [pos, setPos] = useState<Pos | "pending">("pending");
  const [cam, setCam] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { locate().then(setPos); }, []);

  const shot = async (uri: string) => {
    const p = await locate();
    setPhotos((a) => [...a, { uri, lat: p?.lat ?? null, lng: p?.lng ?? null, takenAt: new Date().toISOString() }]);
    if (p) setPos(p);
  };
  const setW = (i: number, patch: Partial<Work>) => setWork((a) => a.map((w, j) => (j === i ? { ...w, ...patch } : w)));
  const save = async () => {
    const rows = work.filter((w) => w.item.trim());
    if (!projectId || !day || manpower === "" || rows.some((w) => !w.unit || w.qty === "")) return setErr(t("required"));
    setBusy(true);
    try {
      const at = pos !== "pending" ? pos : null;
      await enqueueReport({ projectId, date: day, manpower: Number(manpower), issues: issues || null, lat: at?.lat ?? null, lng: at?.lng ?? null,
        work: rows.map((w) => ({ item: w.item.trim(), qty: Number(w.qty), unit: w.unit.trim() })) }, photos);
      router.back();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Select label={`${t("project")} *`} value={projectId} options={projects.data ?? []} onChange={setProjectId} />
      <DateField label={`${t("date")} *`} value={day} onChange={setDay} />
      <Text variant="titleSmall">{t("workDone")}</Text>
      {work.map((w, i) => (
        <Card key={i}><Card.Content style={{ gap: 8 }}>
          <TextInput mode="outlined" label={t("item")} value={w.item} onChangeText={(item) => setW(i, { item })} />
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <TextInput mode="outlined" label={t("qty")} value={w.qty} onChangeText={(qty) => setW(i, { qty })} keyboardType="decimal-pad" style={{ flex: 1 }} />
            <TextInput mode="outlined" label={t("unit")} value={w.unit} onChangeText={(unit) => setW(i, { unit })} style={{ flex: 1 }} placeholder="m / Nos / MT" />
            {work.length > 1 && <IconButton icon="delete" onPress={() => setWork((a) => a.filter((_, j) => j !== i))} />}
          </View>
        </Card.Content></Card>
      ))}
      <Button icon="plus" onPress={() => setWork((a) => [...a, { item: "", qty: "", unit: "" }])}>{t("add")}</Button>
      <TextInput mode="outlined" label={`${t("manpower")} *`} value={manpower} onChangeText={setManpower} keyboardType="number-pad" />
      <TextInput mode="outlined" label={t("issues")} value={issues} onChangeText={setIssues} multiline numberOfLines={3} />
      <Text variant="titleSmall">{t("photos")} ({photos.length})</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {photos.map((p, i) => (
          <View key={p.uri}>
            <Image source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: 8 }} />
            <IconButton icon="close-circle" size={20} style={{ position: "absolute", top: -8, right: -8 }} onPress={() => setPhotos((a) => a.filter((_, j) => j !== i))} />
          </View>
        ))}
      </View>
      <BigButton mode="contained-tonal" icon="camera" onPress={() => setCam(true)}>{t("takePhoto")}</BigButton>
      <HelperText type="info">{pos === "pending" ? t("gettingLocation") : pos ? `📍 ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}` : t("noLocation")}</HelperText>
      {err && <HelperText type="error">{err}</HelperText>}
      <BigButton icon="content-save" loading={busy} onPress={save}>{t("submitReport")}</BigButton>
      <HelperText type="info">{t("offlineSaved")}</HelperText>
      <CameraSheet visible={cam} onClose={() => setCam(false)} onShot={shot} />
    </Screen>
  );
}
