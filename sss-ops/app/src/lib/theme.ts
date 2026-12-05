import { MD3DarkTheme, MD3LightTheme, configureFonts, useTheme } from "react-native-paper";
import { useColorScheme } from "react-native";
import { useSyncExternalStore } from "react";
import { kvGet, kvSet } from "./db";

export type ThemeMode = "system" | "light" | "dark";
let mode: ThemeMode = "system";
const subs = new Set<() => void>();
export async function loadTheme() { const v = (await kvGet("theme")) as ThemeMode | null; if (v) { mode = v; subs.forEach((f) => f()); } }
export async function setTheme(m: ThemeMode) { mode = m; await kvSet("theme", m); subs.forEach((f) => f()); }
export const useThemeMode = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => mode);

// Same palette and type as the website (src/app/globals.css): paper, navy ink, saffron accent.
export const F = { body: "Inter_400Regular", medium: "Inter_500Medium", semibold: "Inter_600SemiBold", head: "SpaceGrotesk_600SemiBold", headBold: "SpaceGrotesk_700Bold" };
const fonts = configureFonts({ config: {
  default: { fontFamily: F.body },
  displayLarge: { fontFamily: F.headBold }, displayMedium: { fontFamily: F.headBold }, displaySmall: { fontFamily: F.headBold },
  headlineLarge: { fontFamily: F.headBold }, headlineMedium: { fontFamily: F.headBold }, headlineSmall: { fontFamily: F.head },
  titleLarge: { fontFamily: F.head }, titleMedium: { fontFamily: F.semibold }, titleSmall: { fontFamily: F.semibold },
  labelLarge: { fontFamily: F.semibold }, labelMedium: { fontFamily: F.medium }, labelSmall: { fontFamily: F.medium },
  // ponytail: bodyLarge left on the system font - Paper TextInput uses it and its floating label never measured with Inter (labels vanished). Retry after a Paper upgrade.
  bodyMedium: { fontFamily: F.body }, bodySmall: { fontFamily: F.body },
} as any });

const lightX = { ink: "#14213D", muted: "#5B6478", line: "#E3DFD5", paper: "#F7F5F0", card: "#FFFFFF", saffron: "#E8A33D", saffronInk: "#8A5A0B", hero: "#14213D", heroText: "#F7F5F0", heroMuted: "#AEB6C8",
  ok: "#1F7A4D", okBg: "#E3F2E8", warn: "#9A6200", warnBg: "#FBEFD8", bad: "#B3261E", badBg: "#FBE4E1", info: "#3B4A6B", infoBg: "#ECEEF3" };
const darkX = { ink: "#F7F5F0", muted: "#AEB6C8", line: "#26335A", paper: "#0D1628", card: "#14213D", saffron: "#F0B25A", saffronInk: "#F0B25A", hero: "#1B2B4F", heroText: "#F7F5F0", heroMuted: "#AEB6C8",
  ok: "#7FD3A2", okBg: "#173D2A", warn: "#F0C27A", warnBg: "#4A3612", bad: "#F2A097", badBg: "#4D1D1A", info: "#C3CBE0", infoBg: "#1F2C4D" };

const light = { ...MD3LightTheme, roundness: 4, fonts, x: lightX, colors: { ...MD3LightTheme.colors,
  primary: "#14213D", onPrimary: "#F7F5F0", primaryContainer: "#E4E8F1", onPrimaryContainer: "#14213D",
  secondary: "#E8A33D", onSecondary: "#14213D", secondaryContainer: "#FBEBD0", onSecondaryContainer: "#5C3B05",
  background: lightX.paper, surface: lightX.card, surfaceVariant: "#EFECE5", onSurface: lightX.ink, onSurfaceVariant: lightX.muted, onBackground: lightX.ink,
  outline: "#CFC9BC", outlineVariant: lightX.line, error: lightX.bad,
  elevation: { ...MD3LightTheme.colors.elevation, level1: "#FFFFFF", level2: "#FBFAF7", level3: "#F3F0EA" } } };
const dark = { ...MD3DarkTheme, roundness: 4, fonts, x: darkX, colors: { ...MD3DarkTheme.colors,
  primary: "#F0B25A", onPrimary: "#14213D", primaryContainer: "#26335A", onPrimaryContainer: "#F7F5F0",
  secondary: "#F0B25A", onSecondary: "#14213D", secondaryContainer: "#4A3612", onSecondaryContainer: "#FBEBD0",
  background: darkX.paper, surface: darkX.card, surfaceVariant: "#1B2B4F", onSurface: darkX.ink, onSurfaceVariant: darkX.muted, onBackground: darkX.ink,
  outline: "#3A4A73", outlineVariant: darkX.line, error: darkX.bad,
  elevation: { ...MD3DarkTheme.colors.elevation, level1: "#14213D", level2: "#182748", level3: "#1B2B4F" } } };

export type AppTheme = typeof light;
export const useAppTheme = () => useTheme<AppTheme>();
export function useResolvedTheme(): AppTheme {
  const sys = useColorScheme();
  const m = useThemeMode();
  return ((m === "system" ? sys === "dark" : m === "dark") ? dark : light) as AppTheme;
}
export const TAP = 56;
