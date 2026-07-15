import { create } from 'zustand';

export type ModalId =
  | 'upload-document'
  | 'book-appointment'
  | 'cancel-appointment'
  | 'delete-document'
  | 'claim-confirmation'
  | 'release-case'
  | 'submit-outcome'
  | 'confirm-outcome'
  | 'reassign-case'
  | 'approve-letter'
  | 'invite-volunteer'
  | 'version-conflict'
  | 'slot-conflict'
  | 'deactivate-user'
  | 'change-role'
  | 'change-password'
  | 'create-user'
  | null;

interface UiState {
  sidebarOpen: boolean;
  activeModal: ModalId;
  /** Case room currently subscribed to over the socket — used to re-subscribe on reconnect. */
  activeCaseId: string | null;
  /** Per-session composer mode for staff (message vs internal note), per case. */
  messageComposeMode: Record<string, 'message' | 'note'>;
  /** Cases with an active AI fallback flag (set by the ai:fallback WS event). */
  aiFallbackCaseIds: Record<string, boolean>;
  openSidebar: () => void;
  closeSidebar: () => void;
  toggleSidebar: () => void;
  openModal: (modal: ModalId) => void;
  closeModal: () => void;
  setActiveCaseId: (caseId: string | null) => void;
  setMessageComposeMode: (caseId: string, mode: 'message' | 'note') => void;
  setAiFallback: (caseId: string, active: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: false,
  activeModal: null,
  activeCaseId: null,
  messageComposeMode: {},
  aiFallbackCaseIds: {},
  openSidebar: () => set({ sidebarOpen: true }),
  closeSidebar: () => set({ sidebarOpen: false }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),
  setActiveCaseId: (caseId) => set({ activeCaseId: caseId }),
  setMessageComposeMode: (caseId, mode) =>
    set((state) => ({ messageComposeMode: { ...state.messageComposeMode, [caseId]: mode } })),
  setAiFallback: (caseId, active) =>
    set((state) => ({ aiFallbackCaseIds: { ...state.aiFallbackCaseIds, [caseId]: active } })),
}));
