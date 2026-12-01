import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { Banner, FAB, IconButton, List, Text, useTheme } from "react-native-paper";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { api, type Page } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { date } from "../../lib/format";
import { discard, onQueueChange, queued, syncNow, type QueueRow } from "../../lib/sync";
import { useT } from "../../i18n";

export default function Reports() {
  const t = useT();
  const { colors } = useTheme();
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
      <FlatList data={items} keyExtractor={(i) => i.id} contentContainerStyle={{ paddingBottom: 96 }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { syncNow(); q.refetch(); }} />}
        onEndReached={() => q.hasNextPage && q.fetchNextPage()}
        ListHeaderComponent={queue.length ? (
          <View>
            <Banner visible icon="cloud-upload" actions={[{ label: t("syncNow"), onPress: () => syncNow() }]}>{`${queue.length} · ${t("queued")}`}</Banner>
            {queue.map((r) => {
              const p = JSON.parse(r.payload);
              return <List.Item key={r.id} title={`${p.date} · ${t("manpower")} ${p.manpower}`} description={r.last_error ?? t("queued")} left={(l) => <List.Icon {...l} icon="clock-outline" />}
                right={() => <IconButton icon="delete" onPress={() => discard(r.id)} />} style={{ minHeight: 64 }} />;
            })}
          </View>
        ) : undefined}
        ListEmptyComponent={!queue.length ? <Text style={{ textAlign: "center", padding: 32 }}>{q.isLoading ? t("loading") : q.error ? (q.error as Error).message : t("empty")}</Text> : undefined}
        renderItem={({ item }) => (
          <List.Item title={`${item.project?.code ?? ""} · ${date(item.date)}`} description={`${t("manpower")}: ${item.manpower} · ${item.photos?.length ?? 0} 📷${item.issues ? " · ⚠" : ""}`}
            onPress={() => router.push(`/report/${item.id}`)} style={{ minHeight: 72 }} left={(l) => <List.Icon {...l} icon="check-circle" />} />
        )} />
      {can("ENGINEER") && <FAB icon="plus" label={t("newReport")} style={{ position: "absolute", right: 16, bottom: 16 }} onPress={() => router.push("/report/new")} />}
    </View>
  );
}
