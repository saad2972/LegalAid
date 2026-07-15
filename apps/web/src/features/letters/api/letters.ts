import { apiClient } from '@/api/client';
import type { Letter } from '@/types';

export function listLetters(caseId: string): Promise<Letter[]> {
  return apiClient.get<Letter[]>(`/cases/${caseId}/letters`).then((res) => res.data);
}

export function createLetter(caseId: string, body: { useAi: boolean }): Promise<Letter> {
  return apiClient.post<Letter>(`/cases/${caseId}/letters`, body).then((res) => res.data);
}

export function updateLetter(caseId: string, letterId: string, body: { contentJson: string }): Promise<Letter> {
  return apiClient.patch<Letter>(`/cases/${caseId}/letters/${letterId}`, body).then((res) => res.data);
}

export function approveLetter(caseId: string, letterId: string): Promise<Letter> {
  return apiClient.post<Letter>(`/cases/${caseId}/letters/${letterId}/approve`).then((res) => res.data);
}

export function draftLetterWithAi(caseId: string, letterId: string): Promise<Letter & { aiFallback: boolean }> {
  return apiClient
    .post<Letter & { aiFallback: boolean }>(`/cases/${caseId}/letters/${letterId}/draft-ai`)
    .then((res) => res.data);
}
