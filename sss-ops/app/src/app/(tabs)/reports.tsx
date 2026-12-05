import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { Banner, FAB, IconButton } from "react-native-paper";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { api, type Page } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { date } from "../../lib/format";
import { discard, onQueueChange, queued, syncNow, type QueueRow } from "../../lib/sync";
import { useT } from "../../i18n";
import { useAppTheme } from "../../lib/theme";
import { EmptyState, ListRow, Loading, Panel } from "../../components/ui";

export default function Reports() {
  const t = useT();
  const { colors, x } = useAppTheme();
  const { can } = useAuth();
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const refreshQueue = useCallback(() => { queued().then(setQueue); }, []);
  const q = useInfiniteQuery({
    queryKey: ["siteReports", "list"], initialPageParam: 1,
    queryFn: ({ pageParam }) => api<Page<any>>(`/site-reports?page=${pageParam}&pageSize=20`),
    getNextPageParam: (l) => (l.page * l.pageSize < l.total ? l.page + 1 : undefined),
  });
  useEffect(() => { refreshQueue(); return onQueueChange(() => { refreshQueue(); q.refetch(); }); }, []);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList data={items} keyExtractor={(i) => i.id} contentContainerStyle={{ paddingBottom: 110, paddingTop: 4 }} ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { syncNow(); q.refetch(); }} />}
        onEndReached={() => q.hasNextPage && q.fetchNextPage()}
        ListHeaderComponent={queue.length ? (
          <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}>
            <Banner visible icon="cloud-upload" style={{ borderRadius: 16, backgroundColor: x.warnBg }} actions={[{ label: t("syncNow"), onPress: () => syncNow() }]}>{`${queue.length} · ${t("queued")}`}</Banner>
            {queue.map((r) => {
              const p = JSON.parse(r.payload);
              return <Panel key={r.id}><ListRow icon="cloud-clock-outline" tone="warn" title={`${p.date} · ${t("manpower")} ${p.manpower}`} subtitle={r.last_error ?? t("queued")}
                right={<IconButton icon="delete-outline" iconColor={x.bad} onPress={() => discard(r.id)} />} /></Panel>;
            })}
          </View>
        ) : undefined}
        ListEmptyComponent={!queue.length ? (q.isLoading ? <View style={{ height: 240 }}><Loading /></View>
          : <EmptyState icon={q.error ? "cloud-off-outline" : "clipboard-text-outline"} title={q.error ? (q.error as Error).message : t("empty")} hint={!q.error && can("ENGINEER") ? t("noReportsHint") : undefined} />) : undefined}
        renderItem={({ item }) => (
          <Panel style={{ marginHorizontal: 16 }}>
            <ListRow icon="hard-hat" tone={item.issues ? "warn" : "ok"} title={`${item.project?.code ?? ""} · ${item.project?.name ?? ""}`}
              subtitle={`${date(item.date)} · ${t("manpower")} ${item.manpower} · ${item.photos?.length ?? 0} ${t("photosShort")}`}
              badge={item.issues ? { text: "issues", tone: "warn" } : null} onPress={() => router.push(`/report/${item.id}`)} />
          </Panel>
        )} />
      {can("ENGINEER") && <FAB icon="plus" label={t("newReport")} color="#14213D" style={{ position: "absolute", right: 16, bottom: 20, backgroundColor: x.saffron, borderRadius: 18 }} onPress={() => router.push("/report/new")} />}
    </View>
  );
}
