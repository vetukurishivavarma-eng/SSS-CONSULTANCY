import { useEffect } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { date, lakh } from "../../lib/format";
import { scheduleComplianceReminders } from "../../lib/notifications";
import { F, useAppTheme } from "../../lib/theme";
import { useT } from "../../i18n";
import { Divider, EmptyState, ErrorView, IconTile, ListRow, Loading, Panel, SectionHeader, type IconName } from "../../components/ui";

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "goodMorning" : h < 17 ? "goodAfternoon" : "goodEvening"; };

function Quick({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { x } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ flex: 1, alignItems: "center", gap: 8, paddingVertical: 4 }, pressed && { opacity: 0.7 }]}>
      <IconTile icon={icon} tone="accent" size={52} />
      <Text style={{ fontSize: 12, fontFamily: F.semibold, color: x.ink, textAlign: "center" }} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

export default function Dashboard() {
  const t = useT();
  const { colors, x } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user, can } = useAuth();
  const q = useQuery({ queryKey: ["dashboard"], queryFn: () => api("/dashboard") });
  const enq = useQuery({ queryKey: ["enquiryUnread"], enabled: can("ACCOUNTS"), queryFn: () => api<{ unread: number }>("/enquiries/unread-count") });
  const comp = useQuery({ queryKey: ["compliance", "upcoming"], enabled: can("ACCOUNTS"), queryFn: () => api<any[]>("/compliance/alerts/upcoming") });
  useEffect(() => { if (comp.data) scheduleComplianceReminders(comp.data); }, [comp.data]);
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorView error={q.error} retry={() => { q.refetch(); }} />;
  const d = q.data;
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  const quick: [IconName, string, string, boolean][] = [
    ["clipboard-plus-outline", t("newReport"), "/report/new", can("ENGINEER")],
    ["receipt-text-outline", t("expenses"), "/r/expenses/new", can("ENGINEER", "ACCOUNTS")],
    ["railroad-light", t("projects"), "/r/projects", can("ENGINEER", "ACCOUNTS")],
    ["stamper", t("approvals"), "/r/approvals", can("ENGINEER", "ACCOUNTS")],
    ["calendar-check-outline", t("compliance"), "/r/compliance", can("ACCOUNTS") && !can("ENGINEER")],
  ];

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl progressViewOffset={insets.top} refreshing={q.isRefetching} onRefresh={() => { q.refetch(); comp.refetch(); enq.refetch(); }} />}>
      {/* Hero */}
      <View style={{ backgroundColor: x.hero, paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: d.pipeline ? 76 : 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: x.heroMuted, fontSize: 13, fontFamily: F.medium }}>{today}</Text>
            <Text style={{ color: x.heroText, fontSize: 26, fontFamily: F.headBold, marginTop: 4 }} numberOfLines={1}>{t(greeting())}, {user?.name?.split(" ")[0]}</Text>
          </View>
          <Pressable onPress={() => router.push("/settings")} hitSlop={10} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(247,245,240,0.12)", alignItems: "center", justifyContent: "center" }}>
            <MaterialCommunityIcons name="cog-outline" size={22} color={x.heroText} />
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
          <View style={{ backgroundColor: x.saffron, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 }}>
            <Text style={{ color: "#14213D", fontSize: 12, fontFamily: F.semibold }}>{user ? t(user.role) : ""}</Text>
          </View>
          <Text style={{ color: x.heroMuted, fontSize: 12 }}>Sahasra Siva Sai Consultancy</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, gap: 14, marginTop: d.pipeline ? -56 : 16 }}>
        {d.pipeline && (
          <Panel>
            <View style={{ flexDirection: "row" }}>
              <Pressable style={{ flex: 1, padding: 16, gap: 6 }} onPress={() => router.push("/r/quotations")}>
                <Text style={{ color: x.muted, fontSize: 11.5, fontFamily: F.semibold, letterSpacing: 0.6, textTransform: "uppercase" }}>{t("pipeline")}</Text>
                <Text style={{ fontFamily: F.headBold, fontSize: 24, color: x.ink }} numberOfLines={1} adjustsFontSizeToFit>{lakh(d.pipeline.value)}</Text>
                <Text style={{ color: x.muted, fontSize: 12 }}>{d.pipeline.count} {t("quotations").toLowerCase()}</Text>
              </Pressable>
              <View style={{ width: 1, backgroundColor: colors.outlineVariant, marginVertical: 16 }} />
              <Pressable style={{ flex: 1, padding: 16, gap: 6 }} onPress={() => router.push("/r/projects")}>
                <Text style={{ color: x.muted, fontSize: 11.5, fontFamily: F.semibold, letterSpacing: 0.6, textTransform: "uppercase" }}>{t("receivables")}</Text>
                <Text style={{ fontFamily: F.headBold, fontSize: 24, color: x.ink }} numberOfLines={1} adjustsFontSizeToFit>{lakh(d.receivables.receivable)}</Text>
                <Text style={{ color: x.muted, fontSize: 12 }}>{t("pending")}</Text>
              </Pressable>
            </View>
          </Panel>
        )}

        <Panel><View style={{ flexDirection: "row", paddingVertical: 16, paddingHorizontal: 8 }}>
          {quick.filter((q) => q[3]).slice(0, 4).map(([i, l, href]) => <Quick key={href} icon={i} label={l} onPress={() => router.push(href as any)} />)}
        </View></Panel>

        {!!enq.data?.unread && (
          <Panel onPress={() => router.push("/r/enquiries")}>
            <ListRow icon="message-text-outline" tone="accent" title={`${enq.data.unread} ${t("newEnquiries")}`} subtitle={t("enquiries")} onPress={() => router.push("/r/enquiries")}
              right={<MaterialCommunityIcons name="chevron-right" size={22} color={x.muted} />} />
          </Panel>
        )}
        {d.pendingExpenses > 0 && can() && (
          <Panel onPress={() => router.push("/r/expenses?status=PENDING")}>
            <ListRow icon="receipt-text-clock-outline" tone="warn" title={t("pendingExpenses")} subtitle={`${d.pendingExpenses} · ${t("approve")} / ${t("reject")}`} onPress={() => router.push("/r/expenses?status=PENDING")}
              right={<MaterialCommunityIcons name="chevron-right" size={22} color={x.muted} />} />
          </Panel>
        )}

        <SectionHeader title={t("overdueApprovals")} count={d.overdueApprovals.length} action={t("approvals")} onAction={() => router.push("/r/approvals")} />
        <Panel>
          {d.overdueApprovals.length ? d.overdueApprovals.map((a: any, i: number) => (
            <View key={a.id}>{i > 0 && <Divider />}
              <ListRow icon="stamper" tone="bad" title={a.stage} subtitle={`${a.project.code} · ${date(a.dueDate)}`} badge={{ text: "overdue", tone: "bad" }} onPress={() => router.push(`/r/approvals/${a.id}`)} />
            </View>
          )) : <EmptyState title={t("noOverdue")} hint={t("noOverdueHint")} />}
        </Panel>

        {can("ACCOUNTS") && <>
          <SectionHeader title={t("complianceDue")} count={d.compliance.length} action={t("compliance")} onAction={() => router.push("/r/compliance")} />
          <Panel>
            {d.compliance.length ? d.compliance.map((c: any, i: number) => (
              <View key={c.id}>{i > 0 && <Divider />}
                <ListRow icon="calendar-alert" tone={c.overdue ? "bad" : "warn"} title={c.title} subtitle={date(c.dueDate)} onPress={() => router.push(`/r/compliance/${c.id}`)}
                  badge={{ text: c.overdue ? "overdue" : "PENDING", tone: c.overdue ? "bad" : "warn" }} />
              </View>
            )) : <EmptyState icon="calendar-check-outline" title={t("nothingDue")} hint={t("nothingDueHint")} />}
          </Panel>
        </>}

        <SectionHeader title={t("todayReports")} count={d.todayReports.length} action={t("reports")} onAction={() => router.push("/reports")} />
        <Panel>
          {d.todayReports.length ? d.todayReports.map((r: any, i: number) => (
            <View key={r.id}>{i > 0 && <Divider />}
              <ListRow icon="hard-hat" tone="ok" title={`${r.project.code} · ${r.project.name}`} subtitle={`${t("manpower")} ${r.manpower} · ${r.photos.length} ${t("photosShort")}`} onPress={() => router.push(`/report/${r.id}`)} />
            </View>
          )) : <EmptyState icon="clipboard-text-outline" title={t("noReportsToday")} hint={can("ENGINEER") ? t("noReportsHint") : undefined} />}
        </Panel>
      </View>
    </ScrollView>
  );
}
