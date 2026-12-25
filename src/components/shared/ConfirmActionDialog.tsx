"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { type ApiErrorResponse } from "@/types/api.types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  pendingLabel?: string;
  destructive?: boolean;
  /** Performs the action; must resolve to a `{ success, message }` result. */
  action: () => Promise<{ success: true; message: string } | ApiErrorResponse>;
  /** React Query keys to refresh after success. */
  invalidateKeys?: string[][];
  successMessage?: string;
  /** Called after a successful action, e.g. router.refresh() for server-rendered lists. */
  onSuccess?: () => void;
}

/** Generic confirm dialog that runs a server action, toasts the result and refreshes queries. */
const ConfirmActionDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  pendingLabel = "Working...",
  destructive = false,
  action,
  invalidateKeys = [],
  successMessage,
  onSuccess,
}: ConfirmActionDialogProps) => {
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useMutation({ mutationFn: action });

  const handleConfirm = async () => {
    const result = await mutateAsync();

    if (!result.success) {
      toast.error(result.message || "Something went wrong");
      return;
    }

    toast.success(successMessage || result.message || "Done");
    onOpenChange(false);
    invalidateKeys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
    onSuccess?.();
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{description}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              void handleConfirm();
            }}
          >
            {isPending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ConfirmActionDialog;
