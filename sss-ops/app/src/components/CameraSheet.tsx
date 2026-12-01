import { useRef, useState } from "react";
import { Modal, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Button, IconButton, Text } from "react-native-paper";
import { useT } from "../i18n";
import { BigButton } from "./ui";

export function CameraSheet({ visible, onClose, onShot }: { visible: boolean; onClose: () => void; onShot: (uri: string) => void }) {
  const t = useT();
  const ref = useRef<CameraView>(null);
  const [perm, request] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const shoot = async () => {
    if (!ref.current || busy) return;
    setBusy(true);
    try { const p = await ref.current.takePictureAsync({ quality: 0.6, skipProcessing: false }); if (p?.uri) onShot(p.uri); onClose(); }
    finally { setBusy(false); }
  };
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="slide">
      {!perm?.granted ? (
        <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 16 }}>
          <Text variant="titleMedium">Camera permission needed</Text>
          <BigButton onPress={request}>Allow camera</BigButton>
          <Button onPress={onClose}>{t("cancel")}</Button>
        </View>
      ) : (
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          <CameraView ref={ref} style={{ flex: 1 }} facing="back" />
          <View style={{ flexDirection: "row", justifyContent: "space-around", alignItems: "center", padding: 24 }}>
            <IconButton icon="close" iconColor="#fff" size={36} onPress={onClose} />
            <IconButton icon="camera" mode="contained" size={48} onPress={shoot} disabled={busy} />
            <View style={{ width: 60 }} />
          </View>
        </View>
      )}
    </Modal>
  );
}
