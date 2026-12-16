import { getRoundMap, getVisitsMap, listGeoClients } from "@/api/carte.api";
import { listRounds } from "@/api/rounds.api";
import LeafletMap, {
  LeafletClientMarker,
  LeafletPolylinePoint,
  LeafletRoundPoint,
  LeafletVisitMarker,
} from "@/components/LeafletMap";
import { canAccessCarteModule } from "@/constants/permissions";
import { PRIMARY } from "@/constants/theme";
import { startBackgroundGeocode } from "@/services/geocode-clients";
import { useSession } from "@/stores/auth.store";
import { useRvtSheetStore } from "@/stores/rvt-sheet.store";
import {
  GeoClient,
  RoundMapPoint,
  VisitMapPoint,
} from "@/types/carte.types";
import { Round } from "@/types/rvt.types";
import { formatDateLabel } from "@/utils/rvt-format";
import { FontAwesome5 } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type CarteSegment = "clients" | "tournees";
type TypeFilter = "all" | "client" | "prospect";
type StatusFilter = "all" | "located" | "pending" | "stale" | "not_found";

const CLIENT_COLOR = "#1e88e5";
const PROSPECT_COLOR = "#fb8c00";
const VISIT_COLOR = "#6a1b9a";

const EMPTY_CLIENTS: LeafletClientMarker[] = [];
const EMPTY_VISITS: LeafletVisitMarker[] = [];
const EMPTY_ROUND_POINTS: LeafletRoundPoint[] = [];
const EMPTY_ROUND_POLYLINE: LeafletPolylinePoint[] = [];

const pad = (n: number) => String(n).padStart(2, "0");

const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const formatDateFr = (iso: string) => {
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const defaultDateRange = () => {
  const to = new Date();
  const from = new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
  return { from: toDateInput(from), to: toDateInput(to) };
};

const hasCoords = (
  c: GeoClient,
): c is GeoClient & { latitude: number; longitude: number } =>
  typeof c.latitude === "number" &&
  Number.isFinite(c.latitude) &&
  typeof c.longitude === "number" &&
  Number.isFinite(c.longitude);

const locationLevelLabel = (level: GeoClient["locationLevel"]) => {
  switch (level) {
    case "adresse":
      return "Adresse géolocalisée";
    case "ville":
      return "Position approximative (ville)";
    case "manuel":
      return "Position manuelle";
    case "introuvable":
      return "Introuvable";
    default:
      return "Non localisé";
  }
};

export default function RvtCarteScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const canAccess = canAccessCarteModule(user);
  const openCarteClientsFilters = useRvtSheetStore(
    (s) => s.openCarteClientsFilters,
  );
  const openCarteTourneesFilters = useRvtSheetStore(
    (s) => s.openCarteTourneesFilters,
  );

  const [segment, setSegment] = useState<CarteSegment>("clients");
  const [recenterSignal, setRecenterSignal] = useState(0);

  // ---------------- Clients & prospects ----------------
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [showVisits, setShowVisits] = useState(false);
  const initialRange = useMemo(() => defaultDateRange(), []);
  const [fromDate, setFromDate] = useState(initialRange.from);
  const [toDate, setToDate] = useState(initialRange.to);
  const [selectedClient, setSelectedClient] = useState<GeoClient | null>(null);

  const clientsQuery = useQuery({
    queryKey: ["carte", "clients"],
    queryFn: listGeoClients,
    enabled: canAccess,
    staleTime: 2 * 60 * 1000,
  });

  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data]);

  useEffect(() => {
    if (!canAccess) return;
    const stop = startBackgroundGeocode(() => {
      queryClient.invalidateQueries({ queryKey: ["carte", "clients"] });
    });
    return stop;
  }, [canAccess, queryClient]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;

      const located = hasCoords(c);
      if (statusFilter === "located" && (!located || c.coordinatesStale)) {
        return false;
      }
      if (
        statusFilter === "pending" &&
        (located || c.locationLevel === "introuvable")
      ) {
        return false;
      }
      if (statusFilter === "stale" && (!located || !c.coordinatesStale)) {
        return false;
      }
      if (statusFilter === "not_found" && c.locationLevel !== "introuvable") {
        return false;
      }

      if (q) {
        const haystack = [
          c.societe,
          c.ville,
          c.adresse,
          c.telephone,
          c.commercial_nom,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [clients, typeFilter, statusFilter, search]);

  const locatedClients = useMemo(
    () => filteredClients.filter(hasCoords),
    [filteredClients],
  );

  const locatedCount = locatedClients.length;
  const staleCount = useMemo(
    () => locatedClients.filter((c) => c.coordinatesStale).length,
    [locatedClients],
  );
  const pendingCount = filteredClients.length - locatedCount;

  const clientMarkers = useMemo<LeafletClientMarker[]>(
    () =>
      segment === "clients"
        ? locatedClients.map((c) => ({
            id: c.id,
            latitude: c.latitude,
            longitude: c.longitude,
            type: c.type,
            stale: c.coordinatesStale,
            label: c.societe || `Client #${c.id}`,
          }))
        : EMPTY_CLIENTS,
    [locatedClients, segment],
  );

  const appliedClientFiltersCount =
    (typeFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (showVisits ? 1 : 0);

  const handleOpenClientsFilters = useCallback(() => {
    openCarteClientsFilters({
      initialType: typeFilter,
      initialStatus: statusFilter,
      initialShowVisits: showVisits,
      initialFrom: fromDate,
      initialTo: toDate,
      onApply: (values) => {
        setTypeFilter(values.type);
        setStatusFilter(values.status);
        setShowVisits(values.showVisits);
        setFromDate(values.from);
        setToDate(values.to);
      },
      onReset: () => {
        setTypeFilter("all");
        setStatusFilter("all");
        setShowVisits(false);
        setFromDate(initialRange.from);
        setToDate(initialRange.to);
      },
    });
  }, [
    fromDate,
    initialRange.from,
    initialRange.to,
    openCarteClientsFilters,
    showVisits,
    statusFilter,
    toDate,
    typeFilter,
  ]);

  const visitsQuery = useQuery({
    queryKey: ["carte", "visits", fromDate, toDate],
    queryFn: () => getVisitsMap({ from: fromDate, to: toDate }),
    enabled:
      canAccess && segment === "clients" && showVisits && fromDate <= toDate,
    staleTime: 60 * 1000,
  });

  const visitPoints = useMemo(
    () =>
      (visitsQuery.data ?? []).filter(
        (v): v is VisitMapPoint & { latitude: number; longitude: number } =>
          typeof v.latitude === "number" &&
          Number.isFinite(v.latitude) &&
          typeof v.longitude === "number" &&
          Number.isFinite(v.longitude),
      ),
    [visitsQuery.data],
  );

  const visitMarkers = useMemo<LeafletVisitMarker[]>(
    () =>
      segment === "clients" && showVisits
        ? visitPoints.map((v) => ({
            visitId: v.visitId,
            latitude: v.latitude,
            longitude: v.longitude,
            label: `${v.clientName} · ${formatDateLabel(v.visitedAt)}`,
          }))
        : EMPTY_VISITS,
    [segment, showVisits, visitPoints],
  );

  // ---------------- Tournées ----------------
  const [selectedRoundId, setSelectedRoundId] = useState<string | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<RoundMapPoint | null>(
    null,
  );

  const roundsQuery = useQuery({
    queryKey: ["carte", "rounds"],
    queryFn: () => listRounds({ page: 1, perPage: 50 }),
    enabled: canAccess && segment === "tournees",
    staleTime: 2 * 60 * 1000,
  });

  const rounds = useMemo<Round[]>(
    () => roundsQuery.data?.data ?? [],
    [roundsQuery.data],
  );

  const effectiveRoundId = useMemo(() => {
    if (
      selectedRoundId &&
      rounds.some((r) => String(r.id) === String(selectedRoundId))
    ) {
      return selectedRoundId;
    }
    const openRound = rounds.find((r) => r.status === "open");
    const next = openRound ?? rounds[0];
    return next ? String(next.id) : null;
  }, [rounds, selectedRoundId]);

  const selectedRound = useMemo(
    () =>
      rounds.find((r) => String(r.id) === String(effectiveRoundId)) ?? null,
    [effectiveRoundId, rounds],
  );

  const handleOpenTourneesFilters = useCallback(() => {
    openCarteTourneesFilters({
      rounds,
      selectedRoundId: effectiveRoundId,
      onApply: (roundId) => {
        setSelectedRoundId(roundId);
        setSelectedPoint(null);
      },
    });
  }, [effectiveRoundId, openCarteTourneesFilters, rounds]);

  const roundMapQuery = useQuery({
    queryKey: ["carte", "round", effectiveRoundId],
    queryFn: () => getRoundMap({ roundId: String(effectiveRoundId) }),
    enabled: canAccess && segment === "tournees" && Boolean(effectiveRoundId),
    staleTime: 60 * 1000,
  });

  const roundData = roundMapQuery.data;
  const roundPoints = useMemo(
    () => roundData?.points ?? [],
    [roundData?.points],
  );
  const unlocatedVisits = useMemo(
    () => roundData?.unlocated ?? [],
    [roundData?.unlocated],
  );

  const roundMarkers = useMemo<LeafletRoundPoint[]>(
    () =>
      segment === "tournees"
        ? roundPoints.map((p, index) => ({
            visitId: p.visitId,
            latitude: p.latitude,
            longitude: p.longitude,
            order: index + 1,
            approximate: p.locationStatus === "GPS_APPROXIMATE",
            label: `${p.clientName} · ${formatDateLabel(p.startedAt)}`,
          }))
        : EMPTY_ROUND_POINTS,
    [roundPoints, segment],
  );

  const roundPolyline = useMemo<LeafletPolylinePoint[]>(
    () =>
      segment === "tournees"
        ? roundPoints.map((p) => ({
            latitude: p.latitude,
            longitude: p.longitude,
          }))
        : EMPTY_ROUND_POLYLINE,
    [roundPoints, segment],
  );

  const fitKey = useMemo(() => {
    if (segment === "clients") {
      return `clients:${recenterSignal}:${locatedClients
        .map((c) => c.id)
        .join(",")}`;
    }
    return `round:${recenterSignal}:${effectiveRoundId ?? ""}:${roundPoints
      .map((p) => p.visitId)
      .join(",")}`;
  }, [
    effectiveRoundId,
    locatedClients,
    recenterSignal,
    roundPoints,
    segment,
  ]);

  const openVisit = useCallback(
    (visitId: string) => {
      router.navigate({
        pathname: "/rvt/details/[visitId]",
        params: { visitId },
      });
    },
    [router],
  );

  const handleClientPress = useCallback(
    (id: number) => {
      const found = clients.find((c) => c.id === id);
      if (found) setSelectedClient(found);
    },
    [clients],
  );

  const handleRoundPointPress = useCallback(
    (visitId: string) => {
      const found = roundPoints.find((p) => p.visitId === visitId);
      if (found) setSelectedPoint(found);
    },
    [roundPoints],
  );

  const openDirections = useCallback((client: GeoClient) => {
    if (
      typeof client.latitude !== "number" ||
      typeof client.longitude !== "number"
    ) {
      return;
    }
    void Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${client.latitude},${client.longitude}`,
    );
  }, []);

  if (!canAccess) {
    return (
      <View style={styles.lockScreen}>
        <FontAwesome5 name="lock" size={34} color="#bbb" />
        <Text style={styles.lockText}>
          {
            "Vous n'avez pas la permission « géographie client » pour accéder à la carte."
          }
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.segmentBar}>
        <Pressable
          onPress={() => {
            setSegment("clients");
            setSelectedPoint(null);
          }}
          style={[
            styles.segmentButton,
            segment === "clients" && styles.segmentButtonActive,
          ]}
        >
          <FontAwesome5
            name="map-marked-alt"
            size={12}
            color={segment === "clients" ? "#fff" : "#7a8496"}
            solid
          />
          <Text
            style={[
              styles.segmentText,
              segment === "clients" && styles.segmentTextActive,
            ]}
          >
            Clients
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setSegment("tournees");
            setSelectedClient(null);
          }}
          style={[
            styles.segmentButton,
            segment === "tournees" && styles.segmentButtonActive,
          ]}
        >
          <FontAwesome5
            name="route"
            size={12}
            color={segment === "tournees" ? "#fff" : "#7a8496"}
            solid
          />
          <Text
            style={[
              styles.segmentText,
              segment === "tournees" && styles.segmentTextActive,
            ]}
          >
            Tournées
          </Text>
        </Pressable>
      </View>

      {segment === "clients" ? (
        <View style={styles.flex}>
          <View style={styles.controlsCard}>
            <View style={styles.searchRow}>
              <View style={styles.searchWrap}>
                <FontAwesome5 name="search" size={12} color="#9aa3b2" />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Société, ville, adresse, téléphone..."
                  placeholderTextColor="#9aa3b2"
                  style={styles.searchInput}
                  returnKeyType="search"
                />
                {search.length ? (
                  <Pressable onPress={() => setSearch("")} hitSlop={8}>
                    <FontAwesome5 name="times" size={12} color="#9aa3b2" />
                  </Pressable>
                ) : null}
              </View>
              <Pressable
                onPress={handleOpenClientsFilters}
                style={styles.filterButton}
                hitSlop={6}
              >
                {appliedClientFiltersCount > 0 ? (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>
                      {appliedClientFiltersCount}
                    </Text>
                  </View>
                ) : null}
                <FontAwesome5
                  name="filter"
                  size={15}
                  color={
                    appliedClientFiltersCount > 0 ? PRIMARY : "#7a8496"
                  }
                />
              </Pressable>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.statsText} numberOfLines={1}>
                {filteredClients.length} résultat
                {filteredClients.length > 1 ? "s" : ""} · {locatedCount}{" "}
                localisé
                {locatedCount > 1 ? "s" : ""}
                {staleCount > 0
                  ? ` · ${staleCount} obsolète${staleCount > 1 ? "s" : ""}`
                  : ""}
                {pendingCount > 0 ? ` · ${pendingCount} sans position` : ""}
              </Text>
            </View>
            {showVisits ? (
              <View style={styles.visitsSummaryRow}>
                <FontAwesome5 name="flag" size={10} color={VISIT_COLOR} solid />
                <Text style={styles.visitsSummaryText} numberOfLines={1}>
                  Visites du {formatDateFr(fromDate)} au {formatDateFr(toDate)}
                </Text>
                <Text style={styles.visitCountText}>
                  {visitsQuery.isFetching
                    ? "Chargement..."
                    : `${visitPoints.length} visite${visitPoints.length > 1 ? "s" : ""}`}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.mapWrap}>
            <LeafletMap
              style={StyleSheet.absoluteFill}
              clients={clientMarkers}
              visits={visitMarkers}
              roundPoints={EMPTY_ROUND_POINTS}
              roundPolyline={EMPTY_ROUND_POLYLINE}
              fitMode="clients"
              fitKey={fitKey}
              onClientPress={handleClientPress}
              onVisitPress={openVisit}
              onRoundPointPress={handleRoundPointPress}
            />

            <Pressable
              style={styles.recenterButton}
              onPress={() => setRecenterSignal((v) => v + 1)}
              hitSlop={6}
            >
              <FontAwesome5 name="crosshairs" size={16} color={PRIMARY} />
            </Pressable>

            {clientsQuery.isLoading ? (
              <View style={styles.mapOverlay}>
                <ActivityIndicator color={PRIMARY} />
                <Text style={styles.overlayText}>
                  Chargement des clients...
                </Text>
              </View>
            ) : null}

            {clientsQuery.isError ? (
              <View style={styles.mapOverlay}>
                <FontAwesome5
                  name="exclamation-circle"
                  size={24}
                  color="#ef4444"
                />
                <Text style={styles.overlayText}>
                  Impossible de charger les clients géolocalisés.
                </Text>
                <Pressable
                  onPress={() => clientsQuery.refetch()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryButtonText}>Réessayer</Text>
                </Pressable>
              </View>
            ) : null}

            {!clientsQuery.isLoading &&
            !clientsQuery.isError &&
            filteredClients.length === 0 ? (
              <View style={styles.mapOverlay}>
                <FontAwesome5 name="map-marked-alt" size={24} color="#bbb" />
                <Text style={styles.overlayText}>
                  Aucun client ne correspond à ces filtres.
                </Text>
              </View>
            ) : null}

            {selectedClient ? (
              <View style={styles.selectedCard}>
                <View style={styles.selectedHeader}>
                  <View
                    style={[
                      styles.selectedDot,
                      {
                        backgroundColor:
                          selectedClient.type === "prospect"
                            ? PROSPECT_COLOR
                            : CLIENT_COLOR,
                      },
                    ]}
                  />
                  <Text style={styles.selectedTitle} numberOfLines={1}>
                    {selectedClient.societe || "Sans nom"}
                  </Text>
                  <Pressable
                    onPress={() => setSelectedClient(null)}
                    hitSlop={8}
                  >
                    <FontAwesome5 name="times" size={14} color="#9aa3b2" />
                  </Pressable>
                </View>
                <Text style={styles.selectedSubtitle}>
                  {selectedClient.type === "prospect" ? "Prospect" : "Client"}
                  {selectedClient.ville ? ` · ${selectedClient.ville}` : ""}
                  {selectedClient.adresse ? ` · ${selectedClient.adresse}` : ""}
                </Text>
                {selectedClient.telephone ? (
                  <Text style={styles.selectedMeta}>
                    Tél. {selectedClient.telephone}
                  </Text>
                ) : null}
                <View style={styles.selectedMetaRow}>
                  <Text style={styles.selectedMeta}>
                    {locationLevelLabel(selectedClient.locationLevel)}
                  </Text>
                  {selectedClient.coordinatesStale ? (
                    <View style={styles.staleBadge}>
                      <FontAwesome5
                        name="exclamation-triangle"
                        size={9}
                        color="#b45309"
                        solid
                      />
                      <Text style={styles.staleBadgeText}>
                        Position à vérifier
                      </Text>
                    </View>
                  ) : null}
                </View>
                {hasCoords(selectedClient) ? (
                  <Pressable
                    onPress={() => openDirections(selectedClient)}
                    style={styles.directionsButton}
                  >
                    <FontAwesome5 name="directions" size={12} color={PRIMARY} />
                    <Text style={styles.directionsButtonText}>Itinéraire</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.flex}>
          <View style={styles.controlsCard}>
            <Pressable
              onPress={handleOpenTourneesFilters}
              style={styles.tourneeSelector}
            >
              <View style={styles.tourneeSelectorIcon}>
                <FontAwesome5 name="route" size={12} color={PRIMARY} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.tourneeSelectorLabel}>
                  {selectedRound
                    ? `Tournée · ${selectedRound.status === "open" ? "En cours" : "Clôturée"}`
                    : "Tournée"}
                </Text>
                <Text style={styles.tourneeSelectorValue} numberOfLines={1}>
                  {roundsQuery.isLoading
                    ? "Chargement des tournées..."
                    : selectedRound
                      ? selectedRound.nom || `Tournée #${selectedRound.id}`
                      : "Aucune tournée disponible"}
                </Text>
              </View>
              <FontAwesome5 name="chevron-down" size={12} color="#98a1b0" />
            </Pressable>
            <View style={styles.statsRow}>
              <Text style={styles.statsText} numberOfLines={1}>
                {roundData
                  ? `${roundPoints.length} visite${roundPoints.length > 1 ? "s" : ""} localisée${roundPoints.length > 1 ? "s" : ""}${unlocatedVisits.length ? ` · ${unlocatedVisits.length} sans position` : ""}`
                  : roundMapQuery.isFetching
                    ? "Chargement de la tournée..."
                    : "Sélectionnez une tournée"}
              </Text>
            </View>
          </View>

          <View style={styles.mapWrap}>
            <LeafletMap
              style={StyleSheet.absoluteFill}
              clients={EMPTY_CLIENTS}
              visits={EMPTY_VISITS}
              roundPoints={roundMarkers}
              roundPolyline={roundPolyline}
              fitMode="round"
              fitKey={fitKey}
              onClientPress={handleClientPress}
              onVisitPress={openVisit}
              onRoundPointPress={handleRoundPointPress}
            />

            <Pressable
              style={styles.recenterButton}
              onPress={() => setRecenterSignal((v) => v + 1)}
              hitSlop={6}
            >
              <FontAwesome5 name="crosshairs" size={16} color={PRIMARY} />
            </Pressable>

            {roundMapQuery.isLoading ? (
              <View style={styles.mapOverlay}>
                <ActivityIndicator color={PRIMARY} />
                <Text style={styles.overlayText}>
                  Chargement de la carte...
                </Text>
              </View>
            ) : null}

            {roundMapQuery.isError ? (
              <View style={styles.mapOverlay}>
                <FontAwesome5
                  name="exclamation-circle"
                  size={24}
                  color="#ef4444"
                />
                <Text style={styles.overlayText}>
                  Impossible de charger les données cartographiques de la
                  tournée.
                </Text>
                <Pressable
                  onPress={() => roundMapQuery.refetch()}
                  style={styles.retryButton}
                >
                  <Text style={styles.retryButtonText}>Réessayer</Text>
                </Pressable>
              </View>
            ) : null}

            {!roundMapQuery.isLoading &&
            !roundMapQuery.isError &&
            roundData &&
            roundPoints.length === 0 ? (
              <View style={styles.mapOverlay}>
                <FontAwesome5 name="map-marker-alt" size={24} color="#bbb" />
                <Text style={styles.overlayText}>
                  Aucune visite localisée pour cette tournée.
                </Text>
              </View>
            ) : null}

            {selectedPoint ? (
              <View style={styles.selectedCard}>
                <View style={styles.selectedHeader}>
                  <View style={styles.selectedDot} />
                  <Text style={styles.selectedTitle} numberOfLines={1}>
                    {selectedPoint.clientName || "Client inconnu"}
                  </Text>
                  <Pressable
                    onPress={() => setSelectedPoint(null)}
                    hitSlop={8}
                  >
                    <FontAwesome5 name="times" size={14} color="#9aa3b2" />
                  </Pressable>
                </View>
                <Text style={styles.selectedSubtitle}>
                  {selectedPoint.city ? `${selectedPoint.city} · ` : ""}
                  {formatDateLabel(selectedPoint.startedAt)}
                </Text>
                <Text style={styles.selectedMeta}>
                  {selectedPoint.locationStatus === "GPS_VALIDATED"
                    ? "Position GPS validée"
                    : selectedPoint.locationStatus === "GPS_APPROXIMATE"
                      ? "Position GPS approximative"
                      : "Position GPS indisponible"}
                  {selectedPoint.results?.length
                    ? ` · ${selectedPoint.results.join(", ")}`
                    : ""}
                </Text>
                <Pressable
                  onPress={() => openVisit(selectedPoint.visitId)}
                  style={styles.directionsButton}
                >
                  <FontAwesome5 name="eye" size={12} color={PRIMARY} />
                  <Text style={styles.directionsButtonText}>
                    Voir le rapport
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          {unlocatedVisits.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.unlocatedRow}
            >
              {unlocatedVisits.map((visit) => (
                <Pressable
                  key={`unlocated-${visit.visitId}`}
                  onPress={() => openVisit(visit.visitId)}
                  style={styles.unlocatedChip}
                >
                  <FontAwesome5
                    name="map-marker-alt"
                    size={10}
                    color="#ef4444"
                  />
                  <Text style={styles.unlocatedText} numberOfLines={1}>
                    {visit.clientName || `Visite #${visit.visitId}`}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingBottom: 8,
  },
  flex: {
    flex: 1,
  },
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
  segmentBar: {
    flexDirection: "row",
    backgroundColor: "#eceef2",
    borderRadius: 10,
    padding: 3,
    marginBottom: 8,
  },
  segmentButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 8,
    borderRadius: 8,
  },
  segmentButtonActive: {
    backgroundColor: PRIMARY,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7a8496",
  },
  segmentTextActive: {
    color: "#fff",
  },
  controlsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eef0f3",
    padding: 8,
    marginBottom: 8,
    gap: 6,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f4f6f8",
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 34,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: "#11181C",
    paddingVertical: 0,
  },
  filterButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f6f8",
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: PRIMARY,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
  },
  visitsSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  visitsSummaryText: {
    flex: 1,
    fontSize: 11,
    color: "#4b5563",
  },
  tourneeSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
  },
  tourneeSelectorIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: PRIMARY + "14",
  },
  tourneeSelectorLabel: {
    fontSize: 11,
    color: "#7a8496",
    fontWeight: "600",
  },
  tourneeSelectorValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1a1a2e",
    marginTop: 1,
  },
  chipsRow: {
    gap: 6,
    alignItems: "center",
    paddingRight: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "#f1f3f6",
    maxWidth: 180,
  },
  chipActive: {
    backgroundColor: PRIMARY,
  },
  chipText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#5b6575",
  },
  chipTextActive: {
    color: "#fff",
  },
  chipDivider: {
    width: 1,
    height: 18,
    backgroundColor: "#e2e6eb",
    marginHorizontal: 2,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  statsText: {
    flex: 1,
    fontSize: 11,
    color: "#6b7280",
  },
  visitsToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: VISIT_COLOR + "55",
    backgroundColor: VISIT_COLOR + "10",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  visitsToggleActive: {
    backgroundColor: VISIT_COLOR,
  },
  visitsToggleText: {
    fontSize: 11,
    fontWeight: "700",
    color: VISIT_COLOR,
  },
  visitsToggleTextActive: {
    color: "#fff",
  },
  visitsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e6eb",
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  dateButtonText: {
    fontSize: 11,
    color: "#374151",
    fontWeight: "600",
  },
  visitCountText: {
    marginLeft: "auto",
    fontSize: 11,
    color: VISIT_COLOR,
    fontWeight: "700",
  },
  mapWrap: {
    flex: 1,
    minHeight: 280,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#dfe3e8",
    backgroundColor: "#e9eef3",
  },
  recenterButton: {
    position: "absolute",
    right: 10,
    bottom: 70,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  mapOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(247,248,250,0.82)",
    paddingHorizontal: 24,
    gap: 8,
  },
  overlayText: {
    fontSize: 13,
    color: "#4b5563",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 4,
    backgroundColor: PRIMARY,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  selectedCard: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e6e9ed",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    gap: 3,
  },
  selectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  selectedDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: CLIENT_COLOR,
  },
  selectedTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: "#11181C",
  },
  selectedSubtitle: {
    fontSize: 12,
    color: "#4b5563",
  },
  selectedMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  selectedMeta: {
    fontSize: 11,
    color: "#6b7280",
  },
  staleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fef3c7",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  staleBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#b45309",
  },
  directionsButton: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: PRIMARY + "12",
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  directionsButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: PRIMARY,
  },
  unlocatedRow: {
    gap: 6,
    paddingTop: 8,
    paddingBottom: 2,
  },
  unlocatedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#f3d4d4",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 5,
    maxWidth: 190,
  },
  unlocatedText: {
    fontSize: 11,
    color: "#4b5563",
    fontWeight: "600",
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  pickerCard: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    gap: 10,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#11181C",
  },
  pickerClose: {
    alignSelf: "flex-end",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pickerCloseText: {
    color: PRIMARY,
    fontWeight: "700",
    fontSize: 13,
  },
});
