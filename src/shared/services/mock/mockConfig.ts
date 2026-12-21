export const MOCK_SSE_EVENT = "stayhub:cms-mock-sse";

export const isMockModeEnabled = (): boolean => {
  return (
    import.meta.env.VITE_USE_MOCK === "true" && import.meta.env.MODE !== "test"
  );
};

export interface CmsMockSsePayload {
  channel: "notification";
  data: unknown;
}

export const emitCmsMockSse = (payload: CmsMockSsePayload) => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CmsMockSsePayload>(MOCK_SSE_EVENT, { detail: payload }),
  );
};
