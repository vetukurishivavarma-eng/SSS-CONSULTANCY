import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
const DEFAULT = (Constants.expoConfig?.extra?.apiUrl as string) ?? "http://10.0.2.2:4000";
let url = DEFAULT;
export const apiUrl = () => url;
export async function loadApiUrl() { url = (await SecureStore.getItemAsync("apiUrl")) || DEFAULT; }
export async function setApiUrl(v: string) { url = v.replace(/\/+$/, "") || DEFAULT; await SecureStore.setItemAsync("apiUrl", url); }
