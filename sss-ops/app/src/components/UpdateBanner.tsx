import { useEffect } from "react";
import { AppState, Pressable, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Updates from "expo-updates";
import { F } from "../lib/theme";
import { useT } from "../i18n";

let lastCheck = 0, fetched = false;
/** Checks for an update and downloads it. The automatic check at launch gives up after 3 s, which a sleeping
 *  free-plan server (~30-60 s to wake) always misses, so we also check later and whenever the app comes back. */
async function checkNow(force = false) {
  if (__DEV__ || !Updates.isEnabled || fetched) return;
  if (!force && Date.now() - lastCheck < 60_000) return;
  lastCheck = Date.now();
  try {
    const r = await Updates.checkForUpdateAsync();
    if (r.isAvailable) fetched = (await Updates.fetchUpdateAsync()).isNew;
  } catch { lastCheck = 0; } // server still waking: allow the next attempt
}

/** Floating pill at the top while an in-app update downloads; tap to restart once it is ready. */
export function UpdateBanner() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { isDownloading, downloadProgress, isUpdatePending } = Updates.useUpdates();
  useEffect(() => {
    // Retry while the server wakes up: 20 s, 60 s, 2 min after opening, then on every return to the app.
    const timers = [20_000, 60_000, 120_000].map((ms) => setTimeout(() => checkNow(true), ms));
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") checkNow(); });
    return () => { timers.forEach(clearTimeout); sub.remove(); };
  }, []);
  if (!isDownloading && !isUpdatePending) return null;
  const pct = Math.round((downloadProgress ?? 0) * 100);
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: insets.top + 6, left: 0, right: 0, alignItems: "center", zIndex: 100, elevation: 100 }}>
      <Pressable disabled={!isUpdatePending} onPress={() => Updates.reloadAsync()}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#E8A33D", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, overflow: "hidden" }}>
        <MaterialCommunityIcons name={isUpdatePending ? "restart" : "cloud-download-outline"} size={18} color="#14213D" />
        <Text style={{ color: "#14213D", fontFamily: F.semibold, fontSize: 13 }}>
          {isUpdatePending ? t("updateReady") : `${t("updating")}${pct > 0 ? ` ${pct}%` : ""}`}
        </Text>
        {isDownloading && (
          <View style={{ position: "absolute", left: 0, bottom: 0, height: 3, width: `${Math.max(pct, 4)}%`, backgroundColor: "#14213D", opacity: 0.35 }} />
        )}
      </Pressable>
    </View>
  );
}
