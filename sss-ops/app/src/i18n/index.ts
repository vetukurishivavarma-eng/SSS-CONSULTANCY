import i18n from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import { getLocales } from "expo-localization";
import { useCallback, useSyncExternalStore } from "react";
import en from "./en";
import te from "./te";
import { kvGet, kvSet } from "../lib/db";

export type LangMode = "en" | "te" | "both";
export type TKey = keyof typeof en;
let mode = (getLocales()[0]?.languageCode === "te" ? "both" : "en") as LangMode;
const subs = new Set<() => void>();

i18n.use(initReactI18next).init({ resources: { en: { t: en }, te: { t: te } }, ns: ["t"], defaultNS: "t", lng: mode === "te" ? "te" : "en", fallbackLng: "en", interpolation: { escapeValue: false } });

export async function loadLang() { const v = (await kvGet("lang")) as LangMode | null; if (v) await setLang(v, false); }
export async function setLang(m: LangMode, persist = true) {
  mode = m;
  await i18n.changeLanguage(m === "te" ? "te" : "en");
  if (persist) await kvSet("lang", m);
  subs.forEach((f) => f());
}
export const useLangMode = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => mode);

export function useT() {
  const { t } = useTranslation();
  const m = useLangMode();
  return useCallback((key: TKey | string, opts?: Record<string, unknown>) => {
    if (m !== "both") return (opts ? t(key, opts as any) : t(key)) as string;
    const e = i18n.t(key, { ...opts, lng: "en" }) as string, l = i18n.t(key, { ...opts, lng: "te" }) as string;
    return e === l ? e : `${e} / ${l}`;
  }, [t, m]);
}
export default i18n;
