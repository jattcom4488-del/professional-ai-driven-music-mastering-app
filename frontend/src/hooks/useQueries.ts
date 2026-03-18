import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import type { AudioMetadata } from '../backend';

export function useGetAllAudioMetadata() {
  const { actor, isFetching } = useActor();

  return useQuery<AudioMetadata[]>({
    queryKey: ['audioMetadata', 'all'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllAudioMetadata();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetMyAudioMetadata() {
  const { actor, isFetching } = useActor();

  return useQuery<AudioMetadata | null>({
    queryKey: ['audioMetadata', 'my'],
    queryFn: async () => {
      if (!actor) return null;
      try {
        return await actor.getMyAudioMetadata();
      } catch (error) {
        return null;
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDeleteAudioMetadata() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error('Actor not initialized');
      await actor.deleteAudioMetadata();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audioMetadata'] });
    },
  });
}
