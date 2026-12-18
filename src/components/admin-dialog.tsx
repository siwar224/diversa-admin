"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Notice } from "@/components/admin-ui";

export function AdminDialog({ title, description, children, onClose, busy = false, wide = false, elevated = false }: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  wide?: boolean;
  elevated?: boolean;
}) {
  const opener = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={`admin-dialog-overlay${elevated ? " admin-dialog-overlay-confirm" : ""}`} />
        <Dialog.Content
          className={`admin-dialog${wide ? " admin-dialog-wide" : ""}${elevated ? " admin-dialog-confirm" : ""}`}
          {...(!description ? { "aria-describedby": undefined } : {})}
          onInteractOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}
          onOpenAutoFocus={(event) => {
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            event.preventDefault();
            heading.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (opener.current?.isConnected) {
              event.preventDefault();
              opener.current.focus();
            }
          }}
        >
          <header className="admin-dialog-heading">
            <div>
              <Dialog.Title ref={heading} tabIndex={-1}>{title}</Dialog.Title>
              {description && <Dialog.Description className="muted mt-1">{description}</Dialog.Description>}
            </div>
            <Dialog.Close className="icon-button" aria-label="Fermer la fenêtre" disabled={busy}>
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </header>
          <div className="admin-dialog-body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConfirmDialog({ title, description, action, onClose, onConfirm, destructive = false }: {
  title: string;
  description: string;
  action: string;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
  destructive?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>();

  async function confirm() {
    setPending(true);
    setError(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (failure) {
      setError(failure);
      setPending(false);
    }
  }

  return (
    <AdminDialog title={title} description={description} onClose={onClose} busy={pending} elevated>
      <Notice error={error} />
      <div className="dialog-actions">
        <button className="button button-outline" type="button" onClick={onClose} disabled={pending}>Annuler</button>
        <button className={`button ${destructive ? "button-danger" : "button-primary"}`} type="button"
          onClick={() => void confirm()} disabled={pending}>
          {pending ? "Traitement…" : action}
        </button>
      </div>
    </AdminDialog>
  );
}
