import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { FAB, Searchbar } from "react-native-paper";
import { useInfiniteQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { api, type Page } from "../lib/api";
import { useAuth } from "../lib/auth";
import { resources } from "../lib/resources";
import { F, useAppTheme } from "../lib/theme";
import { useT } from "../i18n";
import { EmptyState, ErrorView, ListRow, Loading, Panel, type IconName } from "./ui";

const ICONS: Record<string, IconName> = {
  quotations: "file-document-edit-outline", projects: "railroad-light", approvals: "stamper", vendors: "storefront-outline",
  purchaseOrders: "truck-delivery-outline", expenses: "receipt-text-outline", ledger: "swap-vertical", promoters: "account-tie-outline",
  compliance: "calendar-check-outline", documents: "file-lock-outline", users: "account-key-outline", enquiries: "message-text-outline",
};

export function ResourceList({ res, params = {}, header }: { res: string; params?: Record<string, string>; header?: React.ReactElement }) {
  const r = resources[res];
  const t = useT();
  const { colors, x } = useAppTheme();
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
  const writable = can(...r.write) && !r.readOnly;
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={items} keyExtractor={(i) => i.id}
        ListHeaderComponent={<View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12, gap: 12 }}>{header}
          <Searchbar placeholder={t("search")} value={q} onChangeText={setQ} elevation={0}
            style={{ backgroundColor: x.card, borderRadius: 14, borderWidth: 1, borderColor: colors.outlineVariant, height: 50 }}
            inputStyle={{ fontFamily: F.body, minHeight: 0 }} iconColor={x.muted} /></View>}
        ListEmptyComponent={query.isLoading ? <View style={{ height: 240 }}><Loading /></View> : query.error ? <ErrorView error={query.error} retry={() => { query.refetch(); }} />
          : <EmptyState icon={ICONS[res] ?? "inbox-outline"} title={t("empty")} hint={writable ? t("emptyHint") : undefined} />}
        refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => { query.refetch(); }} />}
        onEndReached={() => query.hasNextPage && !query.isFetchingNextPage && query.fetchNextPage()}
        contentContainerStyle={{ paddingBottom: 110 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const b = r.badge?.(item);
          return (
            <Panel style={{ marginHorizontal: 16 }}>
              <ListRow icon={ICONS[res]} tone={b?.tone ?? "info"} title={r.primary(item)} subtitle={r.secondary(item)} amount={r.amount?.(item)} badge={b} onPress={() => open(item.id)} />
            </Panel>
          );
        }}
      />
      {writable && <FAB icon="plus" label={t("add")} color="#14213D" style={{ position: "absolute", right: 16, bottom: 20, backgroundColor: x.saffron, borderRadius: 18 }} onPress={create} />}
    </View>
  );
}
