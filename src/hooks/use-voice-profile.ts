"use client";

/**
 * useVoiceProfile — load, infer, and update the adaptive voice profile
 * for a persona.
 *
 * Usage:
 *   const { profile, infer, updateModulation, isLoading } = useVoiceProfile(personaId);
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiJson } from "@/lib/api";
import type { AdaptiveVoiceProfile, ModulationSettingsPayload } from "@/types/api";

function profileKey(personaId: string) {
  return ["voice-profile", personaId] as const;
}

export function useVoiceProfile(personaId: string | null | undefined) {
  const qc = useQueryClient();

  // ── Load ────────────────────────────────────────────────────────────────
  const query = useQuery({
    queryKey: profileKey(personaId ?? ""),
    queryFn: () =>
      apiJson<AdaptiveVoiceProfile>(`/voice/profile/${personaId}`, {
        method: "GET",
      }),
    enabled: !!personaId,
    staleTime: 5 * 60_000, // profiles rarely change — cache 5 min
  });

  // ── Re-infer ────────────────────────────────────────────────────────────
  const inferMutation = useMutation({
    mutationFn: () =>
      apiJson<AdaptiveVoiceProfile>(`/voice/profile/${personaId}/infer`, {
        method: "POST",
      }),
    onSuccess: (data) => {
      if (personaId) qc.setQueryData(profileKey(personaId), data);
    },
  });

  // ── Update modulation ───────────────────────────────────────────────────
  const modulationMutation = useMutation({
    mutationFn: (modulation: Partial<ModulationSettingsPayload>) =>
      apiJson<AdaptiveVoiceProfile>("/voice/profile/modulation", {
        method: "PATCH",
        body: JSON.stringify({ personaId, modulation }),
      }),
    onSuccess: (data) => {
      if (personaId) qc.setQueryData(profileKey(personaId), data);
    },
  });

  return {
    profile: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error,
    infer: inferMutation.mutateAsync,
    isInferring: inferMutation.isPending,
    updateModulation: modulationMutation.mutateAsync,
    isUpdatingModulation: modulationMutation.isPending,
  };
}
