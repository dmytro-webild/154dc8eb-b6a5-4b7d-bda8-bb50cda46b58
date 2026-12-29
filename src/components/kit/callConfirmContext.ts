import { createContext, useContext } from "react";

export const CALL_CONFIRM_HREF = "tel:+38121000000";
export const CALL_CONFIRM_NUMBER = "060-123-456";

export type CallConfirmContextValue = {
  openCallConfirm: () => void;
};

export const CallConfirmContext = createContext<CallConfirmContextValue | null>(null);

export const useCallConfirm = () => useContext(CallConfirmContext);
