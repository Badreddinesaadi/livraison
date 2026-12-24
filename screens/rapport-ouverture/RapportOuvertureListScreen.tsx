import {
  deleteRapportOuverture,
  envoyerRapportOuverture,
  getRapportOuvertureById,
  listRapportsOuverture,
} from "@/api/rapport-ouverture.api";
import Loader from "@/components/Loader";
import { RapportOuvertureCard } from "@/components/RapportOuvertureCard";
import { Button } from "@/components/ui/button";
import {
  hasRapportOuverturePermission,
  isRapportOuvertureAdmin,
} from "@/constants/permissions";
import { Colors, PRIMARY } from "@/constants/theme";
import { useSession } from "@/stores/auth.store";
import { useRapportOuvertureStore } from "@/stores/rapport-ouverture.store";
import {
  RapportOuvertureActionItem,
  useRapportOuvertureSheetStore,
} from "@/stores/rapport-ouverture-sheet.store";
import {
  RapportOuverture,
  RAPPORT_OUVERTURE_STATUT_LABELS,
  isRapportBrouillon,
} from "@/types/rapport-ouverture.types";
import { formatRapportDate, todayIsoDate } from "@/utils/rapport-ouverture";
import { FontAwesome5 } from "@expo/vector-icons";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

const CREATE_ROUTE =
  "/(app)/(drawer)/(stack)/ouverture-client/create/visite";

export default function RapportOuvertureListScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const isAdmin = isRapportOuvertureAdmin(user);
  const canList =
    hasRapportOuverturePermission(user, "LIST") || isAdmin;
  const canCreate = hasRapportOuverturePermission(user, "CREATE");
  const canUpdate = hasRapportOuverturePermission(user, "UPDATE");
  const canDeletePerm = hasRapportOuverturePermission(user, "DELETE");

  const formStore = useRapportOuvertureStore();
  const filters = useRapportOuvertureSheetStore((s) => s.filters);
  const openFilters = useRapportOuvertureSheetStore((s) => s.openFilters);
  const openActionsSheet = useRapportOuvertureSheetStore((s) => s.openActions);
  const openDeleteConfirm = useRapportOuvertureSheetStore(
    (s) => s.openDeleteConfirm,
  );
  const finishDelete = useRapportOuvertureSheetStore((s) => s.finishDelete);

  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchText]);

  const filtersCount = useMemo(
    () => Object.values(filters).filter(Boolean).length,
    [filters],
  );

  const isOwner = (item: RapportOuverture) =>
    Number(item.idCreateur) === Number(user?.user_id);
  const isDraft = (item: RapportOuverture) =>
    isRapportBrouillon(item.statut);
  const canEditReport = (item: RapportOuverture) =>
    canUpdate && isOwner(item) && isDraft(item);
  const canSendReport = (item: RapportOuverture) =>
    isOwner(item) && isDraft(item);
  const canDeleteReport = (item: RapportOuverture) =>
    isDraft(item) && (isAdmin || (canDeletePerm && isOwner(item)));

  const { mutate: deleteMutate } = useMutation({
    mutationFn: deleteRapportOuverture,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rapports-ouverture"] });
      Toast.show({
        type: "success",
        text1: "Rapport supprimé",
        text2: "Le rapport a été supprimé avec succès.",
      });
    },
    onError: (error: any) => {
      Toast.show({
        type: "error",
        text1: "Suppression impossible",
        text2: error?.message || "Impossible de supprimer ce rapport.",
      });
    },
    onSettled: finishDelete,
  });

  const { mutate: sendMutate } = useMutation({
    mutationFn: envoyerRapportOuverture,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rapports-ouverture"] });
      Toast.show({
        type: "success",
        text1: "Rapport envoyé",
        text2: "Le rapport a été envoyé et verrouillé.",
      });
    },
    onError: (error: any) => {
      Toast.show({
        type: "error",
        text1: "Envoi impossible",
        text2: error?.message || "Impossible d'envoyer ce rapport.",
      });
    },
  });

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useInfiniteQuery({
      queryKey: ["rapports-ouverture", "list", debouncedSearch, filters],
      queryFn: ({ pageParam }) =>
        listRapportsOuverture({
          page: pageParam,
          search: debouncedSearch || undefined,
          filters,
        }),
      enabled: canList,
      initialPageParam: 1,
      getNextPageParam: (lastPage) => {
        const pagination = lastPage.pagination;
        if (!pagination || pagination.page >= pagination.totalPages) {
          return undefined;
        }
        return pagination.page + 1;
      },
    });

  const listData = useMemo(
    () => data?.pages.flatMap((page) => page.data ?? []) ?? [],
    [data],
  );

  const handleCreate = () => {
    formStore.reset();
    formStore.setFields({
      visite_par: user?.name ?? "",
      date_visite: todayIsoDate(),
    });
    router.navigate(CREATE_ROUTE as any);
  };

  const handleEdit = async (item: RapportOuverture) => {
    if (!item.id || !canEditReport(item)) return;
    try {
      const full = item.lignes
        ? item
        : await getRapportOuvertureById({ id: String(item.id) });
      if (!full) {
        Toast.show({
          type: "error",
          text1: "Rapport introuvable",
          text2: "Impossible de charger ce rapport.",
        });
        return;
      }
      formStore.hydrateFromReport(full);
      router.navigate(CREATE_ROUTE as any);
    } catch (error: any) {
      Toast.show({
        type: "error",
        text1: "Chargement impossible",
        text2: error?.message || "Impossible de charger ce rapport.",
      });
    }
  };

  const confirmSend = (item: RapportOuverture) => {
    if (!canSendReport(item)) return;
    Alert.alert(
      "Envoyer le rapport",
      `Le rapport « ${item.raison_sociale || `#${item.id}`} » sera verrouillé et ne pourra plus être modifié. Continuer ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Envoyer",
          onPress: () => sendMutate({ id: String(item.id) }),
        },
      ],
    );
  };

  const handleDelete = (item: RapportOuverture) => {
    if (!canDeleteReport(item)) return;
    openDeleteConfirm({
      rapportId: item.id,
      label: item.raison_sociale || `#${item.id}`,
      onConfirm: (id) => deleteMutate({ id: String(id) }),
    });
  };

  const handleOpenActions = (item: RapportOuverture) => {
    const actions: RapportOuvertureActionItem[] = [
      {
        id: "view",
        label: "Voir le rapport",
        icon: "eye",
        onPress: () => {
          router.navigate({
            pathname:
              "/(app)/(drawer)/(stack)/ouverture-client/details/[rapportId]",
            params: { rapportId: String(item.id) },
          } as any);
        },
      },
    ];
    if (canEditReport(item)) {
      actions.push({
        id: "edit",
        label: "Modifier",
        icon: "pen",
        onPress: () => handleEdit(item),
      });
    }
    if (canSendReport(item)) {
      actions.push({
        id: "send",
        label: "Envoyer",
        icon: "paper-plane",
        onPress: () => confirmSend(item),
      });
    }
    if (canDeleteReport(item)) {
      actions.push({
        id: "delete",
        label: "Supprimer",
        icon: "trash",
        danger: true,
        onPress: () => handleDelete(item),
      });
    }

    openActionsSheet({
      title: "Actions",
      subtitle: item.raison_sociale || `Rapport #${item.id}`,
      actions,
    });
  };

  const handleOpenFilters = () => {
    openFilters({
      initial: filters,
      onApply: () => {},
      onReset: () => {},
    });
  };

  if (!canList) {
    return (
      <View style={styles.lockScreen}>
        <FontAwesome5 name="lock" size={34} color="#bbb" />
        <Text style={styles.lockText}>
          Vous n'avez pas la permission d'accéder au module Rapport ouverture
          client.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.flex}>
        <View style={styles.searchRow}>
          <View style={styles.searchInputWrap}>
            <FontAwesome5 name="search" size={14} color="#bbb" />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher un rapport..."
              placeholderTextColor="#bbb"
              value={searchText}
              onChangeText={setSearchText}
              clearButtonMode="while-editing"
            />
          </View>

          <Pressable
            onPress={handleOpenFilters}
            style={[
              styles.filterButton,
              filtersCount > 0 && styles.filterButtonSelected,
            ]}
          >
            <FontAwesome5
              name="filter"
              size={18}
              color={filtersCount > 0 ? Colors.light.primary : "#222"}
            />
            {filtersCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{filtersCount}</Text>
              </View>
            )}
          </Pressable>

          {canCreate ? (
            <Button
              preset="filled"
              LeftAccessory={() => (
                <FontAwesome5
                  name="plus"
                  size={20}
                  color={Colors.light.background}
                />
              )}
              size="md"
              onPress={handleCreate}
            />
          ) : null}
        </View>

        {filtersCount > 0 ? (
          <Text style={styles.activeFilters}>
            {filters.statut
              ? RAPPORT_OUVERTURE_STATUT_LABELS[filters.statut]
              : ""}
            {filters.dateFrom
              ? ` · du ${formatRapportDate(filters.dateFrom)}`
              : ""}
            {filters.dateTo ? ` · au ${formatRapportDate(filters.dateTo)}` : ""}
          </Text>
        ) : null}

        <Text style={styles.resultCount}>
          {listData.length} rapport{listData.length !== 1 ? "s" : ""}
        </Text>

        <FlatList
          data={listData}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <RapportOuvertureCard
              item={item}
              isAdmin={isAdmin}
              onView={() => {
                router.navigate({
                  pathname:
                    "/(app)/(drawer)/(stack)/ouverture-client/details/[rapportId]",
                  params: { rapportId: String(item.id) },
                } as any);
              }}
              onOpenActions={() => handleOpenActions(item)}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
          onEndReachedThreshold={0.3}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          ListFooterComponent={isFetchingNextPage ? <Loader /> : null}
          ListEmptyComponent={
            isLoading ? (
              <Loader />
            ) : (
              <View style={styles.emptyState}>
                <FontAwesome5 name="handshake" size={40} color="#ddd" />
                <Text style={styles.emptyText}>Aucun rapport trouvé</Text>
              </View>
            )
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lockScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "#f7f8fa",
  },
  lockText: {
    marginTop: 12,
    color: "#666",
    fontSize: 14,
    textAlign: "center",
  },
  screen: {
    flex: 1,
    paddingHorizontal: 14,
    marginTop: 4,
    backgroundColor: "#f7f8fa",
  },
  flex: {
    flex: 1,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    columnGap: 8,
    marginBottom: 8,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderColor: "#e8e8e8",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    height: 46,
    paddingHorizontal: 10,
    fontSize: 14,
    color: "#222",
  },
  filterButton: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e8e8e8",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  filterButtonSelected: {
    borderColor: Colors.light.primary,
  },
  filterBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  activeFilters: {
    fontSize: 12,
    color: PRIMARY,
    fontWeight: "600",
    marginBottom: 4,
  },
  resultCount: {
    fontSize: 13,
    color: "#aaa",
    marginBottom: 8,
  },
  contentContainer: {
    paddingBottom: 24,
  },
  emptyState: {
    alignItems: "center",
    marginTop: 60,
  },
  emptyText: {
    color: "#ccc",
    marginTop: 14,
    fontSize: 14,
  },
});
