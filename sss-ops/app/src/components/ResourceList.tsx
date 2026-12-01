import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { FAB, List, Searchbar, Text, useTheme } from "react-native-paper";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { api, type Page } from "../lib/api";
import { useAuth } from "../lib/auth";
import { resources } from "../lib/resources";
import { TAP } from "../lib/theme";
import { useT } from "../i18n";
import { ErrorView, Loading, Tone } from "./ui";

export function ResourceList({ res, params = {}, header }: { res: string; params?: Record<string, string>; header?: React.ReactElement }) {
  const r = resources[res];
  const t = useT();
  const { colors } = useTheme();
  const { can } = useAuth();
  const [q, setQ] = useState("");
  const qs = new URLSearchParams({ ...params, ...(q ? { q } : {}), pageSize: "20" });
  const query = useInfiniteQuery({
    queryKey: [res, "list", qs.toString()],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api<Page<any>>(`${r.path}?${qs}&page=${pageParam}`),
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
  });
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const open = (id: string) => router.push((r.detail ? r.detail(id) : `/r/${res}/${id}`) as any);
  const create = () => router.push((r.create ?? `/r/${res}/new?${new URLSearchParams(params)}`) as any);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={items} keyExtractor={(i) => i.id}
        ListHeaderComponent={<View style={{ padding: 12, gap: 12 }}>{header}<Searchbar placeholder={t("search")} value={q} onChangeText={setQ} style={{ minHeight: TAP }} /></View>}
        ListEmptyComponent={query.isLoading ? <Loading /> : query.error ? <ErrorView error={query.error} retry={() => { query.refetch(); }} /> : <Text style={{ textAlign: "center", padding: 32 }}>{t("empty")}</Text>}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => { query.refetch(); }} />}
        onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
        contentContainerStyle={{ paddingBottom: 96 }}
        renderItem={({ item }) => {
          const b = r.badge?.(item);
          return (
            <List.Item title={r.primary(item)} description={r.secondary(item)} onPress={() => open(item.id)} style={{ minHeight: 72 }} titleNumberOfLines={2}
              right={() => <View style={{ alignItems: "flex-end", justifyContent: "center", gap: 4 }}>{r.amount && <Text variant="titleSmall">{r.amount(item)}</Text>}{b && <Tone badge={b} />}</View>} />
          );
        }}
      />
      {can(...r.write) && <FAB icon="plus" label={t("add")} style={{ position: "absolute", right: 16, bottom: 16 }} onPress={create} />}
    </View>
  );
}
