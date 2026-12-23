import RapportOuvertureActionsBottomSheetContent from "@/components/RapportOuvertureActionsBottomSheetContent";
import RapportOuvertureDeleteConfirmBottomSheetContent from "@/components/RapportOuvertureDeleteConfirmBottomSheetContent";
import RapportOuvertureFiltersBottomSheetContent from "@/components/RapportOuvertureFiltersBottomSheetContent";
import RvtSelectOptionBottomSheetContent from "@/components/RvtSelectOptionBottomSheetContent";
import { Button } from "@/components/ui/button";
import { Colors, PRIMARY } from "@/constants/theme";
import { useRapportOuvertureSheetStore } from "@/stores/rapport-ouverture-sheet.store";
import { FontAwesome } from "@expo/vector-icons";
import BottomSheet, { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useQueryClient } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const STEP_ROUTES = [
  "/(app)/(drawer)/(stack)/ouverture-client/create/visite",
  "/(app)/(drawer)/(stack)/ouverture-client/create/local",
  "/(app)/(drawer)/(stack)/ouverture-client/create/activite",
  "/(app)/(drawer)/(stack)/ouverture-client/create/gerant",
  "/(app)/(drawer)/(stack)/ouverture-client/create/fournisseurs",
  "/(app)/(drawer)/(stack)/ouverture-client/create/besoin",
  "/(app)/(drawer)/(stack)/ouverture-client/create/paiement",
];

const STEP_ORDER = [
  "create/visite",
  "create/local",
  "create/activite",
  "create/gerant",
  "create/fournisseurs",
  "create/besoin",
  "create/paiement",
];

export default function StackLayout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const sheetType = useRapportOuvertureSheetStore((s) => s.sheetType);
  const isSheetOpen = useRapportOuvertureSheetStore((s) => s.isSheetOpen);
  const selectConfig = useRapportOuvertureSheetStore((s) => s.selectConfig);
  const deleteConfig = useRapportOuvertureSheetStore((s) => s.deleteConfig);
  const isDeletePending = useRapportOuvertureSheetStore(
    (s) => s.isDeletePending,
  );
  const chooseSelectOption = useRapportOuvertureSheetStore(
    (s) => s.chooseSelectOption,
  );
  const confirmDelete = useRapportOuvertureSheetStore((s) => s.confirmDelete);
  const closeSheet = useRapportOuvertureSheetStore((s) => s.closeSheet);

  const snapPoints = useMemo(() => {
    switch (sheetType) {
      case "ro-select":
        return ["60%"];
      case "ro-actions":
        return ["40%"];
      case "ro-filters":
        return ["62%"];
      case "ro-delete-confirm":
        return ["30%"];
      default:
        return ["50%"];
    }
  }, [sheetType]);

  const isManagedSheetOpen =
    isSheetOpen &&
    (sheetType === "ro-select" ||
      sheetType === "ro-actions" ||
      sheetType === "ro-filters" ||
      sheetType === "ro-delete-confirm");

  const { top, bottom } = useSafeAreaInsets();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const rotation = useRef(new Animated.Value(0));
  const animationRef = useRef<any>(null);
  const timeoutRef = useRef<any>(null);

  const startSpin = () => {
    try {
      rotation.current.setValue(0);
      animationRef.current = Animated.loop(
        Animated.timing(rotation.current, {
          toValue: 1,
          duration: 800,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      animationRef.current.start();
    } catch {
      // noop
    }
  };

  const stopSpin = () => {
    try {
      animationRef.current?.stop();
    } catch {
      // noop
    }
    rotation.current.setValue(0);
    animationRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopSpin();
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isManagedSheetOpen) {
      bottomSheetRef.current?.snapToIndex(0);
      return;
    }
    bottomSheetRef.current?.close();
  }, [isManagedSheetOpen]);

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
      />
    ),
    [],
  );

  return (
    <GestureHandlerRootView style={[styles.root, { paddingBottom: bottom }]}>
      <Stack
        screenOptions={{
          animation: "ios_from_right",
          header: (s) => {
            const stepIndex = STEP_ORDER.indexOf(s.route.name);
            return (
              <View style={[styles.header, { marginTop: top }]}>
                <View style={styles.headerRow}>
                  <TouchableWithoutFeedback
                    onPress={() => {
                      if (stepIndex > 0) {
                        router.navigate(STEP_ROUTES[stepIndex - 1] as any);
                      } else if (s.route.name === "index") {
                        s.navigation.replace("(app)/(drawer)", {});
                      } else {
                        s.navigation.goBack();
                      }
                    }}
                  >
                    <FontAwesome name="arrow-left" size={24} color="black" />
                  </TouchableWithoutFeedback>
                  <Text style={styles.headerTitle} numberOfLines={1}>
                    {headerTitles[s.route.name] ?? "Ouverture client"}
                  </Text>
                  <Button
                    preset="ghost"
                    onPress={() => {
                      if (isRefreshing) return;
                      setIsRefreshing(true);
                      startSpin();
                      queryClient.invalidateQueries({
                        queryKey: ["rapports-ouverture"],
                      });
                      timeoutRef.current = setTimeout(() => {
                        stopSpin();
                        setIsRefreshing(false);
                      }, 1500);
                    }}
                    size="sm"
                    LeftAccessory={() => {
                      const spin = rotation.current.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["0deg", "360deg"],
                      });
                      return (
                        <Animated.View
                          style={{ transform: [{ rotate: spin }] }}
                        >
                          <FontAwesome name="refresh" size={24} color="black" />
                        </Animated.View>
                      );
                    }}
                  ></Button>
                </View>

                {stepIndex >= 0 ? (
                  <View style={styles.progressRow}>
                    {STEP_ORDER.map((name, index) => {
                      const filled = index <= stepIndex;
                      return (
                        <View
                          key={name}
                          style={[
                            styles.progressSegment,
                            filled && styles.progressSegmentFilled,
                          ]}
                        />
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          },
        }}
      />

      <BottomSheet
        onClose={closeSheet}
        ref={bottomSheetRef}
        keyboardBlurBehavior="restore"
        index={-1}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        onChange={(index) => {
          if (index === -1) {
            closeSheet();
          }
        }}
        bottomInset={bottom}
      >
        {sheetType === "ro-select" && selectConfig ? (
          <RvtSelectOptionBottomSheetContent
            title={selectConfig.title}
            options={selectConfig.options}
            onSelect={chooseSelectOption}
            selectedId={selectConfig.selectedId}
            enableSearch={selectConfig.enableSearch}
            searchPlaceholder={selectConfig.searchPlaceholder}
          />
        ) : sheetType === "ro-actions" ? (
          <RapportOuvertureActionsBottomSheetContent />
        ) : sheetType === "ro-filters" ? (
          <RapportOuvertureFiltersBottomSheetContent />
        ) : sheetType === "ro-delete-confirm" && deleteConfig ? (
          <RapportOuvertureDeleteConfirmBottomSheetContent
            label={deleteConfig.label}
            isLoading={isDeletePending}
            onCancel={closeSheet}
            onConfirm={confirmDelete}
          />
        ) : (
          <View style={styles.sheetFallback}>
            <Text style={styles.sheetFallbackText}>
              Aucune option disponible
            </Text>
          </View>
        )}
      </BottomSheet>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    backgroundColor: Colors.light.background,
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  headerRow: {
    height: 60,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    columnGap: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    flex: 1,
  },
  progressRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 8,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e5e7eb",
  },
  progressSegmentFilled: {
    backgroundColor: PRIMARY,
  },
  sheetFallback: {
    padding: 16,
  },
  sheetFallbackText: {
    color: "#888",
  },
});

const headerTitles: Record<string, string> = {
  index: "Rapports ouverture client",
  "create/visite": "Visite et client",
  "create/local": "Local, dépôt et moyens",
  "create/activite": "Activité et clientèle",
  "create/gerant": "Gérant et gestion",
  "create/fournisseurs": "Fournisseurs actuels",
  "create/besoin": "Besoin et potentiel",
  "create/paiement": "Conditions de paiement",
  "details/[rapportId]": "Rapport de visite",
};
