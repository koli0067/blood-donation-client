"use client";

import { Button } from "@/components/ui/button";
import type { DonationItem } from "./overview-types";

type DeleteConfirmModalProps = {
  request: DonationItem | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteConfirmModal({
  request,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!request) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
        <h2 className="text-lg font-bold text-slate-950">Confirm Delete</h2>
        <p className="mt-2 text-sm text-slate-600">
          Are you sure you want to delete the donation request for{" "}
          <span className="font-semibold text-slate-900">
            {request.recipientName}
          </span>
          ?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            Confirm Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
