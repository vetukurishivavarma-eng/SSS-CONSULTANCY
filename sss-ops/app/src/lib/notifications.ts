import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { api } from "./api";
import i18n from "../i18n";

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function permitted() {
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("reminders", { name: "Reminders", importance: Notifications.AndroidImportance.HIGH });
  const s = await Notifications.getPermissionsAsync();
  return s.granted || (await Notifications.requestPermissionsAsync()).granted;
}

export async function registerPush() {
  try {
    if (!Device.isDevice || !(await permitted())) return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) return;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api("/auth/push-token", { body: { token: data } });
  } catch {}
}

type Due = { id: string; title: string; dueDate: string; doneOn?: string | null };
export async function scheduleComplianceReminders(items: Due[]) {
  try {
    if (!(await permitted())) return;
    const existing = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(existing.filter((n) => n.identifier.startsWith("cmp-")).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
    const now = Date.now();
    for (const c of items) {
      if (c.doneOn) continue;
      const due = new Date(c.dueDate);
      for (const n of [7, 3, 1]) {
        const at = new Date(due.getFullYear(), due.getMonth(), due.getDate() - n, 9, 0, 0);
        if (at.getTime() <= now) continue;
        await Notifications.scheduleNotificationAsync({
          identifier: `cmp-${c.id}-${n}`,
          content: { title: i18n.t("reminderTitle", { n }), body: c.title },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: "reminders" },
        });
      }
    }
  } catch {}
}
