'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  BOOKING_POLICY_PAGE_PATH,
  BOOKING_POLICY_PDF_URL,
} from '@/lib/constants/legal';

type BookingPolicyConfirmModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmed: () => void;
  isSubmitting?: boolean;
};

export function BookingPolicyConfirmModal({
  open,
  onOpenChange,
  onConfirmed,
  isSubmitting = false,
}: BookingPolicyConfirmModalProps) {
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (open) setAccepted(false);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl" showCloseButton>
        <DialogHeader>
          <DialogTitle className="text-xl">Confirm policies</DialogTitle>
          <DialogDescription className="text-left pt-1 leading-relaxed">
            Before we complete your booking, please read our GDPR, booking, privacy and
            cookie policy.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-muted/40 p-4 space-y-3">
          <Link
            href={BOOKING_POLICY_PAGE_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 text-sm font-medium text-primary hover:underline"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-5 w-5" />
            </span>
            <span>
              Read policy in full
              <span className="block text-xs font-normal text-muted-foreground">
                Opens in a new tab
              </span>
            </span>
          </Link>
          <a
            href={BOOKING_POLICY_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline"
          >
            Or open the original PDF
          </a>
        </div>

        <label className="flex items-start gap-3 cursor-pointer rounded-lg p-1">
          <Checkbox
            checked={accepted}
            onCheckedChange={(v) => setAccepted(v === true)}
            className="mt-0.5"
          />
          <span className="text-sm leading-snug text-foreground">
            I confirm that I have read and agree to the booking, privacy and cookie
            policy.
          </span>
        </label>

        <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="rounded-xl font-semibold"
            disabled={!accepted || isSubmitting}
            onClick={onConfirmed}
          >
            {isSubmitting ? 'Processing…' : 'Complete booking'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
