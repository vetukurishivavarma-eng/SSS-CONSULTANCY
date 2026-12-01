import { useState } from "react";
import { View } from "react-native";
import { Card, List, SegmentedButtons, Text } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { inr } from "../lib/format";
import { useT } from "../i18n";
import { ResourceList } from "../components/ResourceList";
import { Row, Stat } from "../components/ui";

export default function LedgerSummary() {
  const t = useT();
  const [view, setView] = useState<"COMPANY" | "PROMOTER">("COMPANY");
  const s = useQuery({ queryKey: ["ledger", "summary"], queryFn: () => api("/ledger-summary") });
  const d = s.data;
  const header = (
    <View style={{ gap: 12 }}>
      <SegmentedButtons value={view} onValueChange={(v) => setView(v as any)} buttons={[{ value: "COMPANY", label: t("companyView"), style: { minHeight: 48 } }, { value: "PROMOTER", label: t("promoterView"), style: { minHeight: 48 } }]} />
      {d && view === "COMPANY" && <Row><Stat label={t("in")} value={inr(d.company.in)} /><Stat label={t("out")} value={inr(d.company.out)} /><Stat label={t("net")} value={inr(d.company.net)} /></Row>}
      {d && view === "PROMOTER" && (
        <Card>{d.promoters.map((p: any) => (
          <List.Item key={p.id} title={p.name} descriptionNumberOfLines={3}
            description={`${t("salaryPaid")} ${inr(p.salaryPaid)} · ${t("reimbursed")} ${inr(p.reimbursed)}\n${t("loanOutstanding")} ${inr(p.loanOutstanding)}`} />
        ))}{!d.promoters.length && <Text style={{ padding: 16 }}>{t("empty")}</Text>}</Card>
      )}
    </View>
  );
  return <ResourceList key={view} res="ledger" params={{ party: view }} header={header} />;
}
