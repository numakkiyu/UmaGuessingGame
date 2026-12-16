import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import { useTranslation } from "@/i18n";
import { resolvePlayerText } from "@/i18n/player-text";
import { answerConfirmation, cancelConfirmation, confirmationStore } from "@/lib/confirmation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ConfirmationDialog() {
  const { t } = useTranslation("common");
  const { key } = useLocation();
  const active = useSyncExternalStore(
    confirmationStore.subscribe,
    confirmationStore.getSnapshot,
    confirmationStore.getServerSnapshot,
  );
  const [last, setLast] = useState(active);
  if (active && last !== active) setLast(active);
  const request = active ?? last;
  const cancel = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => () => cancelConfirmation(), [key]);
  if (!request) return null;
  const answer = (accepted: boolean) => answerConfirmation(request.id, accepted);
  return (
    <Dialog
      open={!!active}
      onOpenChange={(open) => {
        if (!open) answer(false);
      }}
    >
      <DialogContent
        role="alertdialog"
        className="uma-confirmation-dialog border-t-4 border-t-[var(--color-action-green)]"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancel.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          setLast((previous) => (previous === request ? null : previous));
          const opener = request.opener;
          if (opener?.isConnected && !opener.matches(":disabled, [aria-disabled='true']")) opener.focus();
          else document.getElementById("main-content")?.focus();
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            {request.labels ? resolvePlayerText(request.labels.title) : t(`confirmation.${request.kind}.title`)}
          </DialogTitle>
          <DialogDescription className="mt-2 break-words">{resolvePlayerText(request.message)}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            ref={cancel}
            variant="secondary"
            size="primary"
            className="h-auto min-h-12 whitespace-normal"
            onClick={() => answer(false)}
          >
            {t("confirmation.cancel")}
          </Button>
          <Button
            variant={request.kind === "remove" ? "danger" : "primary"}
            size="primary"
            className="h-auto min-h-12 whitespace-normal"
            onClick={() => answer(true)}
          >
            {request.labels ? resolvePlayerText(request.labels.action) : t(`confirmation.${request.kind}.action`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
