import { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { Button, HelperText } from "react-native-paper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { resources } from "../lib/resources";
import { TAP } from "../lib/theme";
import { useT } from "../i18n";
import { FieldInput } from "./Fields";
import { BigButton, ErrorView, Loading, Screen, Tone } from "./ui";

export function ResourceForm({ res, id, defaults = {} }: { res: string; id: string; defaults?: Record<string, any> }) {
  const r = resources[res];
  const t = useT();
  const qc = useQueryClient();
  const { can } = useAuth();
  const isNew = id === "new";
  const editable = can(...r.write);
  const row = useQuery({ queryKey: [res, id], enabled: !isNew, queryFn: () => api(`${r.path}/${id}`) });
  const [v, setV] = useState<Record<string, any>>(isNew ? { party: r.fields.some((f) => f.name === "party") ? "COMPANY" : undefined, ...defaults } : {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  useEffect(() => { if (row.data) setV(Object.fromEntries(r.fields.filter((f) => f.type !== "secret").map((f) => [f.name, row.data[f.name]]))); }, [row.data]);

  const done = () => { qc.invalidateQueries({ queryKey: [res] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); qc.invalidateQueries({ queryKey: ["ref", res] }); };
  const save = useMutation({
    mutationFn: (body: Record<string, any>) => api(isNew ? r.path : `${r.path}/${id}`, { method: isNew ? "POST" : "PATCH", body }),
    onSuccess: () => { done(); router.back(); },
    onError: (e) => {
      setFormError((e as Error).message);
      if (e instanceof ApiError && e.fields) setErrors(Object.fromEntries(Object.entries(e.fields).map(([k, m]) => [k, m[0]])));
    },
  });
  const act = useMutation({ mutationFn: (path: string) => api(path, { method: "POST", body: {} }), onSuccess: () => { done(); row.refetch(); }, onError: (e) => Alert.alert((e as Error).message) });
  const del = useMutation({ mutationFn: () => api(`${r.path}/${id}`, { method: "DELETE" }), onSuccess: () => { done(); router.back(); } });

  if (!isNew && row.isLoading) return <Loading />;
  if (!isNew && row.error) return <ErrorView error={row.error} retry={() => { row.refetch(); }} />;

  const visible = r.fields.filter((f) => (!f.showIf || f.showIf(v)) && (isNew || !f.createOnly));
  const submit = () => {
    const e: Record<string, string> = {};
    for (const f of visible) if (f.required && !(f.type === "secret" && !isNew) && (v[f.name] == null || v[f.name] === "")) e[f.name] = t("required");
    const rule = r.validate?.(v);
    if (rule) for (const [k, m] of Object.entries(rule)) e[k] = t(m);
    setErrors(e);
    if (Object.keys(e).length) return;
    let body: Record<string, any> = {};
    for (const f of visible) {
      let x = v[f.name];
      if (x === undefined || (f.type === "secret" && !x)) continue;
      if (x === "") x = null;
      if ((f.type === "money" || f.type === "number") && x != null) x = Number(String(x).replace(/,/g, ""));
      if (f.type === "tags" && typeof x === "string") x = x.split(",").map((s) => s.trim()).filter(Boolean);
      body[f.name] = x;
    }
    if (r.normalize) body = r.normalize(body);
    setFormError(null);
    save.mutate(body);
  };
  const confirmDelete = () => Alert.alert(t("delete"), t("confirm"), [{ text: t("cancel") }, { text: t("delete"), style: "destructive", onPress: () => del.mutate() }]);
  const badge = row.data ? r.badge?.(row.data) : null;

  return (
    <Screen>
      {badge && <Tone badge={badge} />}
      {!isNew && r.actions?.filter((a) => can(...a.roles) && (!a.show || a.show(row.data))).map((a) => (
        <BigButton key={a.label} mode="contained-tonal" loading={act.isPending}
          onPress={() => (a.route ? router.push(a.route(id) as any) : act.mutate(a.path(id)))}>{t(a.label)}</BigButton>
      ))}
      <View pointerEvents={editable ? "auto" : "none"} style={{ gap: 12, opacity: editable ? 1 : 0.8 }}>
        {visible.map((f) => <FieldInput key={f.name} field={f} value={v[f.name]} editing={!isNew} error={errors[f.name]} onChange={(x) => setV((p) => ({ ...p, [f.name]: x }))} />)}
      </View>
      {formError && <HelperText type="error">{formError}</HelperText>}
      {editable && <BigButton onPress={submit} loading={save.isPending}>{t("save")}</BigButton>}
      {editable && !isNew && <Button textColor="#C62828" onPress={confirmDelete} contentStyle={{ minHeight: TAP }}>{t("delete")}</Button>}
    </Screen>
  );
}
