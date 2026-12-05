import { Pressable, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Updates from "expo-updates";
import { F } from "../lib/theme";
import { useT } from "../i18n";

/** Floating pill at the top while an in-app update downloads; tap to restart once it is ready. */
export function UpdateBanner() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { isDownloading, downloadProgress, isUpdatePending } = Updates.useUpdates();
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
