import { useEffect } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { Card, List, Text, useTheme } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { date, lakh } from "../../lib/format";
import { scheduleComplianceReminders } from "../../lib/notifications";
import { useT } from "../../i18n";
import { ErrorView, Loading, Row, Stat, Tone } from "../../components/ui";

export default function Dashboard() {
  const t = useT();
  const { colors } = useTheme();
  const { user, can } = useAuth();
  const q = useQuery({ queryKey: ["dashboard"], queryFn: () => api("/dashboard") });
  const comp = useQuery({ queryKey: ["compliance", "upcoming"], enabled: can("ACCOUNTS"), queryFn: () => api<any[]>("/compliance/alerts/upcoming") });
  useEffect(() => { if (comp.data) scheduleComplianceReminders(comp.data); }, [comp.data]);
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorView error={q.error} retry={() => { q.refetch(); }} />;
  const d = q.data;
  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, gap: 12 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); comp.refetch(); }} />}>
      <Text variant="titleMedium">{user?.name} · {t(user!.role)}</Text>
      {d.pipeline && (
        <Row>
          <Stat label={t("pipeline")} value={`${lakh(d.pipeline.value)} (${d.pipeline.count})`} onPress={() => router.push("/r/quotations")} />
          <Stat label={t("receivables")} value={lakh(d.receivables.receivable)} onPress={() => router.push("/r/projects")} />
        </Row>
      )}
      {d.pendingExpenses > 0 && can() && <Stat label={t("pendingExpenses")} value={String(d.pendingExpenses)} onPress={() => router.push("/r/expenses?status=PENDING")} />}
      <Card><Card.Title title={`${t("overdueApprovals")} (${d.overdueApprovals.length})`} />
        {d.overdueApprovals.map((a: any) => <List.Item key={a.id} title={a.stage} description={`${a.project.code} · ${date(a.dueDate)}`} onPress={() => router.push(`/r/approvals/${a.id}`)} right={() => <Tone badge={{ text: "overdue", tone: "bad" }} />} style={{ minHeight: 64 }} />)}
      </Card>
      {can("ACCOUNTS") && (
        <Card><Card.Title title={`${t("complianceDue")} (${d.compliance.length})`} />
          {d.compliance.map((c: any) => <List.Item key={c.id} title={c.title} description={date(c.dueDate)} onPress={() => router.push(`/r/compliance/${c.id}`)} right={() => <Tone badge={{ text: c.overdue ? "overdue" : "PENDING", tone: c.overdue ? "bad" : "warn" }} />} style={{ minHeight: 64 }} />)}
        </Card>
      )}
      <Card><Card.Title title={`${t("todayReports")} (${d.todayReports.length})`} />
        {d.todayReports.map((r: any) => <List.Item key={r.id} title={`${r.project.code} · ${r.project.name}`} description={`${t("manpower")}: ${r.manpower} · ${r.photos.length} 📷`} onPress={() => router.push(`/report/${r.id}`)} style={{ minHeight: 64 }} />)}
      </Card>
    </ScrollView>
  );
}
