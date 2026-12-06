import { useCallback, useEffect, useId, useRef, useState } from "react";
import "../styles/confirm_dialog.css";

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  onConfirm,
  onCancel,
}) {
  const dialog = useRef(null);
  const cancelButton = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      node.showModal();
      cancelButton.current?.focus();
    }
    if (!open && node.open) node.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={message ? messageId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onCancel();
      }}
    >
      <div className="confirm-body">
        <h2 id={titleId}>{title}</h2>
        {message && <p id={messageId}>{message}</p>}
      </div>
      <footer className="confirm-actions">
        <button ref={cancelButton} type="button" className="confirm-btn confirm-btn-ghost" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`confirm-btn ${danger ? "confirm-btn-danger" : ""}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </footer>
    </dialog>
  );
}

export function useConfirm() {
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setRequest({ ...options, resolve });
      }),
    [],
  );

  const finish = (answer) => {
    request?.resolve(answer);
    setRequest(null);
  };

  const dialog = (
    <ConfirmDialog
      open={request !== null}
      title={request?.title ?? ""}
      message={request?.message}
      confirmLabel={request?.confirmLabel}
      cancelLabel={request?.cancelLabel}
      danger={request?.danger}
      onConfirm={() => finish(true)}
      onCancel={() => finish(false)}
    />
  );

  return [confirm, dialog];
}
