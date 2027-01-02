import { createContext, useContext } from "react";

export const CALL_CONFIRM_HREF = "tel:";
export const CALL_CONFIRM_NUMBER = "[UNETI STVARNI BROJ VLASNIKA]";
export const CALL_CONFIRM_IS_CONFIGURED = /\d{6,}/.test(CALL_CONFIRM_HREF);

export type CallConfirmContextValue = {
  openCallConfirm: () => void;
};

export const CallConfirmContext = createContext<CallConfirmContextValue | null>(null);

export const useCallConfirm = () => useContext(CallConfirmContext);
