import { MD3DarkTheme, MD3LightTheme } from "react-native-paper";
import { useColorScheme } from "react-native";
import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./db";

export type ThemeMode = "system" | "light" | "dark";
let mode: ThemeMode = "system";
const subs = new Set<() => void>();
export async function loadTheme() { const v = (await kvGet("theme")) as ThemeMode | null; if (v) { mode = v; subs.forEach((f) => f()); } }
export async function setTheme(m: ThemeMode) { mode = m; await kvSet("theme", m); subs.forEach((f) => f()); }
export const useThemeMode = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => mode);

const brand = { primary: "#1F3A68", secondary: "#E8A33D" };
const light = { ...MD3LightTheme, roundness: 3, colors: { ...MD3LightTheme.colors, ...brand, primaryContainer: "#D8E2F7", secondaryContainer: "#FCE6C3" } };
const dark = { ...MD3DarkTheme, roundness: 3, colors: { ...MD3DarkTheme.colors, primary: "#A9C3F0", secondary: "#F0BE6E", primaryContainer: "#26406E", secondaryContainer: "#5C4416", background: "#0E1420", surface: "#141B2A" } };
export function useAppTheme() {
  const sys = useColorScheme();
  const m = useThemeMode();
  return (m === "system" ? sys === "dark" : m === "dark") ? dark : light;
}
export const TAP = 56;
