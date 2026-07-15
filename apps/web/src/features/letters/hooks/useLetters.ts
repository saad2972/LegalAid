import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/api/queryKeys';
import type { LetterSectionData } from '@/types';
import * as lettersApi from '../api/letters';

export function useLetters(caseId: string) {
  return useQuery({
    queryKey: queryKeys.letters(caseId),
    queryFn: () => lettersApi.listLetters(caseId),
  });
}

export function useCreateLetter(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { useAi: boolean }) => lettersApi.createLetter(caseId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.letters(caseId) });
    },
  });
}

export function useUpdateLetter(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ letterId, sections }: { letterId: string; sections: LetterSectionData[] }) => {
      const contentJson = Object.fromEntries(sections.map((s) => [s.key, s.content]));
      return lettersApi.updateLetter(caseId, letterId, { contentJson: JSON.stringify(contentJson) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.letters(caseId) });
    },
  });
}

export function useApproveLetter(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (letterId: string) => lettersApi.approveLetter(caseId, letterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.letters(caseId) });
    },
  });
}

export function useDraftLetterWithAi(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (letterId: string) => lettersApi.draftLetterWithAi(caseId, letterId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.letters(caseId) });
    },
  });
}
