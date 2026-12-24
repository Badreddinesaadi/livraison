import { getCurrentUser, signInWithEmailAndPassword } from "@/api/auth.api";
import { useStorageState } from "@/hooks/use-storage-state";
import { User } from "@/types/auth.types";
import { onUnauthorized } from "@/utils/auth-events";
import { queryPersister } from "@/utils/offline/persister";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePostHog } from "posthog-react-native";
import { createContext, use, useEffect, useMemo, useRef, type PropsWithChildren } from "react";

const AuthContext = createContext<{
  signIn: (
    email: string,
    password: string,
    onErrorCallback?: (message: string) => void,
  ) => void;
  signInIsPending: boolean;
  signOut: () => void;
  user?: User | null;
  isLoading: boolean;
}>({
  signIn: () => null,
  signOut: () => null,
  user: null,
  isLoading: false,
  signInIsPending: false,
});

// Use this hook to access the user info.
export function useSession() {
  const value = use(AuthContext);
  if (!value) {
    throw new Error("useSession must be wrapped in a <SessionProvider />");
  }

  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const posthog = usePostHog();
  const [[isFinished, session], setSession] = useStorageState("sessionToken");
  // Persist the authenticated user's id so ownership checks keep working even
  // if a cached/restored current-user payload is missing user_id.
  const [[, storedUserId], setStoredUserId] = useStorageState("userId");
  // Persist the analytics id so later launches can identify the same PostHog
  // person even if they have not refetched the current user yet.
  const [[isAnalyticsIdFinished, analyticsDistinctId], setAnalyticsDistinctId] =
    useStorageState("posthogDistinctId");
  const lastIdentifiedKey = useRef<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryFn: async () => {
      const previous = queryClient.getQueryData<User | null>(["currentUser"]);
      const fresh = await getCurrentUser();
      if (!fresh) return fresh;
      if (fresh.user_id != null) return fresh;
      const fallbackId = previous?.user_id ?? (storedUserId ? Number(storedUserId) : null);
      return fallbackId != null && Number.isFinite(fallbackId)
        ? { ...fresh, user_id: fallbackId }
        : fresh;
    },
    queryKey: ["currentUser"],
    enabled: !isFinished && !!session,
  });

  useEffect(() => {
    if (data?.user_id != null && String(data.user_id) !== storedUserId) {
      setStoredUserId(String(data.user_id));
    }
  }, [data?.user_id, storedUserId, setStoredUserId]);

  // The login response only carries name + user_id; role, fonction and
  // idDepartement arrive with the current-user refetch. Re-identify when the
  // available person properties change so the PostHog person gets completed.
  const personProperties = useMemo(() => {
    if (!data) {
      return null;
    }

    return Object.fromEntries(
      Object.entries({
        name: data.name,
        role: data.role,
        fonction: data.fonction,
        idDepartement: data.idDepartement,
      }).filter(([, value]) => value !== undefined && value !== null),
    );
  }, [data]);

  const signInMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      signInWithEmailAndPassword(email, password),

    onSuccess: (data) => {
      console.log("Sign-in successful, received data:", data);
      queryClient.invalidateQueries();
      queryClient.setQueryData(["currentUser"], data || null);
      setSession(data?.token || null);
      if (data?.user_id != null) {
        setStoredUserId(String(data.user_id));
        setAnalyticsDistinctId(`user_${data.user_id}`);
      }
    },
  });

  const signOut = () => {
    queryClient.setQueryData(["currentUser"], null);
    setSession(null);
    setStoredUserId(null);
    void queryPersister.removeClient();
    lastIdentifiedKey.current = null;
    setAnalyticsDistinctId(null);
    posthog.reset();
  };

  // Fired by the request layer on a definitive 401 (expired/invalid token).
  // Surgical logout: drop the token + cached currentUser so the route guard
  // sends the user to sign-in, but keep the offline cache (voyages, depots…).
  useEffect(() => {
    return onUnauthorized(() => {
      queryClient.removeQueries({ queryKey: ["currentUser"] });
      setSession(null);
      setStoredUserId(null);
      lastIdentifiedKey.current = null;
      setAnalyticsDistinctId(null);
      posthog.reset();
    });
  }, [posthog, queryClient, setSession, setStoredUserId, setAnalyticsDistinctId]);

  // Fallback for sessions restored before an analytics id was persisted.
  useEffect(() => {
    if (isAnalyticsIdFinished || analyticsDistinctId || !session) {
      return;
    }
    if (data?.user_id != null) {
      setAnalyticsDistinctId(`user_${data.user_id}`);
    }
  }, [
    analyticsDistinctId,
    data,
    isAnalyticsIdFinished,
    session,
    setAnalyticsDistinctId,
  ]);

  useEffect(() => {
    if (
      isAnalyticsIdFinished ||
      !session ||
      !analyticsDistinctId ||
      !personProperties
    ) {
      return;
    }

    const identityKey = `${analyticsDistinctId}:${JSON.stringify(personProperties)}`;
    if (lastIdentifiedKey.current === identityKey) {
      return;
    }

    posthog.identify(analyticsDistinctId, personProperties);
    lastIdentifiedKey.current = identityKey;
  }, [
    analyticsDistinctId,
    isAnalyticsIdFinished,
    personProperties,
    posthog,
    session,
  ]);

  useEffect(() => {}, [data]);

  useEffect(() => {
    if (!isFinished && session) {
      refetch();
    }
  }, [isFinished, session, refetch]);

  return (
    <AuthContext.Provider
      value={{
        signIn: (
          email: string,
          password: string,
          onErrorCallback?: (message: string) => void,
        ) => {
          // Perform sign-in logic here
          signInMutation.mutate(
            { email, password },
            {
              onError: (error) => {
                if (onErrorCallback) {
                  onErrorCallback(
                    error.message || "Erreur lors de la connexion",
                  );
                }
              },
            },
          );
        },
        signOut,
        // `data` may come from the persisted offline cache; only trust it when a
        // token is actually present, so a stale cache can never re-open the app.
        user: session ? data : null,
        isLoading: isFinished || isLoading,
        signInIsPending: signInMutation.isPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
