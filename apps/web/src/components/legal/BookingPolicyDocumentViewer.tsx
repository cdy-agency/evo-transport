'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, FileText, Maximize2, Minimize2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  BOOKING_POLICY_PDF_EMBED_URL,
  BOOKING_POLICY_PDF_URL,
} from '@/lib/constants/legal';
import { cn } from '@/utils/utils';

export function BookingPolicyDocumentViewer() {
  const shellRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = shellRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      /* unsupported or denied */
    }
  }, []);

  return (
    <div
      ref={shellRef}
      className={cn('flex flex-col bg-card', isFullscreen && 'h-screen w-screen')}
    >
      <div
        className={cn(
          'flex flex-col gap-3 border-b border-border/50 sm:flex-row sm:items-center sm:justify-between',
          'bg-card px-4 py-3 sm:px-5',
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary ring-1 ring-primary/10">
            <FileText className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight truncate">
              Greenbus policy document
            </p>
            <p className="text-xs text-muted-foreground">
              Published PDF · scroll inside the viewer
            </p>
          </div>
        </div>

        <div className="flex flex-row items-center justify-end gap-1 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-full border-border/60 bg-background px-3.5 shadow-none"
            asChild
          >
            <a href={BOOKING_POLICY_PDF_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" />
              Open in tab
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="rounded-full border-border/60 bg-background shadow-none"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
          >
            {isFullscreen ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </Button>
          <Separator orientation="vertical" className="mx-0.5 hidden h-6 sm:block" />
          <Button
            type="button"
            size="sm"
            className="h-9 rounded-full px-4 font-semibold"
            asChild
          >
            <a href={BOOKING_POLICY_PDF_URL} download>
              <Download className="size-4" />
              Download PDF
            </a>
          </Button>
        </div>
      </div>

      <div
        className={cn(
          'relative w-full bg-muted/30',
          isFullscreen ? 'min-h-0 flex-1' : 'min-h-[min(72vh,880px)]',
        )}
      >
        <iframe
          title="Greenbus GDPR Booking Privacy Cookie Policy"
          src={BOOKING_POLICY_PDF_EMBED_URL}
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
    </div>
  );
}
