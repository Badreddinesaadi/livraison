import { geocodeClients } from "@/api/carte.api";
import { GeocodeClientsBatch } from "@/types/carte.types";

type BatchListener = (batch: GeocodeClientsBatch) => void;

const listeners = new Set<BatchListener>();
let activeRefs = 0;
let running = false;

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const runLoop = async () => {
  if (running) return;
  running = true;

  try {
    while (activeRefs > 0) {
      const batch = await geocodeClients({ limit: 50 });
      if (!batch) break;

      console.log(
        `[geocode_clients] totalATraiter=${batch.totalATraiter} limit=${batch.limit}\n${batch.log}`,
      );

      if (activeRefs <= 0) break;
      listeners.forEach((listener) => listener(batch));

      if (batch.totalATraiter <= 0) break;

      // Small pause between passes to let the UI breathe.
      await delay(500);
    }
  } catch (error: any) {
    console.log(
      "[geocode_clients] stopped:",
      error?.message || error || "unknown error",
    );
  } finally {
    running = false;
  }
};

/**
 * Starts the background geocoding loop while at least one consumer is active.
 * Only call this when the user has the `geographie client` LIST permission.
 * Returns a cleanup function that removes the listener and stops the loop when
 * the last consumer unmounts.
 */
export const startBackgroundGeocode = (onBatch: BatchListener) => {
  activeRefs += 1;
  listeners.add(onBatch);

  if (!running) {
    void runLoop();
  }

  return () => {
    listeners.delete(onBatch);
    activeRefs = Math.max(0, activeRefs - 1);
  };
};
