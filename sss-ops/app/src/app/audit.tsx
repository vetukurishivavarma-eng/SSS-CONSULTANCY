import { FlatList } from "react-native";
import { List, useTheme } from "react-native-paper";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api, type Page } from "../lib/api";

export default function Audit() {
  const { colors } = useTheme();
  const q = useInfiniteQuery({ queryKey: ["audit"], initialPageParam: 1, queryFn: ({ pageParam }) => api<Page<any>>(`/audit?page=${pageParam}&pageSize=50`),
    getNextPageParam: (l) => (l.page * l.pageSize < l.total ? l.page + 1 : undefined) });
  return (
    <FlatList style={{ backgroundColor: colors.background }} data={q.data?.pages.flatMap((p) => p.items) ?? []} keyExtractor={(i) => i.id}
      onEndReached={() => q.hasNextPage && q.fetchNextPage()}
      renderItem={({ item }) => <List.Item title={`${item.action} · ${item.entity}`} description={`${new Date(item.at).toLocaleString("en-IN")} · ${item.entityId}`} />} />
  );
}
