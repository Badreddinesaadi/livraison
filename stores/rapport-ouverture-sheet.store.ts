import {
  RapportOuverture,
  RapportOuvertureFilters,
} from "@/types/rapport-ouverture.types";
import { create } from "zustand";

export type RapportOuvertureOption = {
  id: string;
  label: string;
  subLabel?: string;
};

export type RapportOuvertureActionItem = {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  onPress: () => void;
};

type SheetType =
  | "ro-select"
  | "ro-actions"
  | "ro-filters"
  | "ro-delete-confirm"
  | null;

type SelectConfig = {
  title: string;
  options: RapportOuvertureOption[];
  selectedId?: string;
  enableSearch?: boolean;
  searchPlaceholder?: string;
  onSelect: (id: string) => void;
};

type ActionsConfig = {
  title?: string;
  subtitle?: string;
  actions: RapportOuvertureActionItem[];
};

type FiltersConfig = {
  initial: RapportOuvertureFilters;
  onApply: (filters: RapportOuvertureFilters) => void;
  onReset: () => void;
};

type DeleteConfirmConfig = {
  rapportId: number;
  label: string;
  onConfirm: (rapportId: number) => void;
};

type RapportOuvertureSheetState = {
  sheetType: SheetType;
  isSheetOpen: boolean;
  selectConfig: SelectConfig | null;
  actionsConfig: ActionsConfig | null;
  filtersConfig: FiltersConfig | null;
  deleteConfig: DeleteConfirmConfig | null;
  isDeletePending: boolean;
  filters: RapportOuvertureFilters;

  openSelect: (config: SelectConfig) => void;
  chooseSelectOption: (id: string) => void;
  openActions: (config: ActionsConfig) => void;
  openFilters: (config: FiltersConfig) => void;
  applyFilters: (filters: RapportOuvertureFilters) => void;
  resetFilters: () => void;
  openDeleteConfirm: (config: DeleteConfirmConfig) => void;
  confirmDelete: () => void;
  finishDelete: () => void;
  closeSheet: () => void;
};

export const useRapportOuvertureSheetStore =
  create<RapportOuvertureSheetState>((set, get) => ({
    sheetType: null,
    isSheetOpen: false,
    selectConfig: null,
    actionsConfig: null,
    filtersConfig: null,
    deleteConfig: null,
    isDeletePending: false,
    filters: {},

    openSelect: (config) =>
      set({
        sheetType: "ro-select",
        selectConfig: config,
        actionsConfig: null,
        filtersConfig: null,
        deleteConfig: null,
        isDeletePending: false,
        isSheetOpen: true,
      }),
    chooseSelectOption: (id) => {
      const config = get().selectConfig;
      if (!config) return;
      config.onSelect(id);
      set({ isSheetOpen: false });
    },

    openActions: (config) =>
      set({
        sheetType: "ro-actions",
        actionsConfig: config,
        selectConfig: null,
        filtersConfig: null,
        deleteConfig: null,
        isDeletePending: false,
        isSheetOpen: true,
      }),

    openFilters: (config) =>
      set({
        sheetType: "ro-filters",
        filtersConfig: config,
        selectConfig: null,
        actionsConfig: null,
        deleteConfig: null,
        isDeletePending: false,
        isSheetOpen: true,
      }),
    applyFilters: (filters) => {
      const config = get().filtersConfig;
      if (!config) return;
      set({ filters, isSheetOpen: false });
      config.onApply(filters);
    },
    resetFilters: () => {
      const config = get().filtersConfig;
      set({ filters: {}, isSheetOpen: false });
      config?.onReset();
    },

    openDeleteConfirm: (config) =>
      set({
        sheetType: "ro-delete-confirm",
        deleteConfig: config,
        selectConfig: null,
        actionsConfig: null,
        filtersConfig: null,
        isDeletePending: false,
        isSheetOpen: true,
      }),
    confirmDelete: () => {
      const state = get();
      if (state.isDeletePending || !state.deleteConfig) return;
      state.deleteConfig.onConfirm(state.deleteConfig.rapportId);
      set({ isDeletePending: true, isSheetOpen: false });
    },
    finishDelete: () =>
      set({
        isDeletePending: false,
        deleteConfig: null,
      }),

    closeSheet: () =>
      set({
        isSheetOpen: false,
        sheetType: null,
        selectConfig: null,
        actionsConfig: null,
        filtersConfig: null,
        deleteConfig: null,
      }),
  }));

export type RapportOuvertureListItem = RapportOuverture;
