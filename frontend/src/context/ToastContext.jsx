import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import Icon from "../components/icons";

const ToastContext = createContext(null);

let counter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (type, title, message) => {
      const id = ++counter;
      setToasts((current) => [...current, { id, type, title, message }]);
      window.setTimeout(() => dismiss(id), 4800);
      return id;
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (title, message) => push("success", title, message),
      error: (title, message) => push("error", title, message),
      info: (title, message) => push("info", title, message),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className={`toast toast--${item.type}`}>
            <div className="toast__icon">
              <Icon
                name={item.type === "success" ? "checkCircle" : item.type === "error" ? "alertCircle" : "info"}
                size={17}
              />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="toast__title">{item.title}</div>
              {item.message ? <div className="toast__msg">{item.message}</div> : null}
            </div>
            <button className="toast__close" onClick={() => dismiss(item.id)} aria-label="Dismiss">
              <Icon name="x" size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>");
  return context;
};
