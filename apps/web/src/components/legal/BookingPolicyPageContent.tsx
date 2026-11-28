'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  Cookie,
  Download,
  FileCheck,
  Scale,
  Shield,
} from 'lucide-react';

import { Header } from '@/components/landing/Header';
import { BookingPolicyDocumentViewer } from '@/components/legal/BookingPolicyDocumentViewer';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { containerPadding } from '@/lib/constants/layout';
import {
  BOOKING_POLICY_PAGE_PATH,
  BOOKING_POLICY_PDF_URL,
} from '@/lib/constants/legal';

const TOPICS = [
  'Booking terms & passenger duties',
  'Late arrival & no-show rules',
  'Cancellations, refunds & charges',
  'Privacy (GDPR) & data processing',
  'Cookies & similar technologies',
] as const;

export function BookingPolicyPageContent() {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-gradient-to-b from-primary/[0.07] via-primary/[0.02] to-transparent"
        aria-hidden
      />
      <motion.div
        className="pointer-events-none absolute -top-24 right-[10%] h-72 w-72 rounded-full bg-primary/10 blur-3xl"
        aria-hidden
        animate={{ opacity: [0.4, 0.65, 0.4] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />

      <Header />

      <main
        className={`relative mx-auto w-full max-w-7xl flex-1 ${containerPadding.default} pt-[4.25rem] sm:pt-[5rem] pb-12 sm:pb-16`}
      >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Breadcrumb className="mb-5">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/">Home</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Legal</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="mb-8 sm:mb-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 flex flex-wrap gap-2">
                <Badge variant="secondary" className="rounded-full gap-1.5 px-3 py-1">
                  <FileCheck className="size-3.5" />
                  Official document
                </Badge>
                <Badge variant="outline" className="rounded-full gap-1.5 px-3 py-1">
                  <Shield className="size-3.5" />
                  GDPR
                </Badge>
                <Badge variant="outline" className="rounded-full gap-1.5 px-3 py-1">
                  <Cookie className="size-3.5" />
                  Cookies
                </Badge>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
                Booking, privacy &amp; cookie policy
              </h1>
              <p className="mt-3 text-base text-muted-foreground leading-relaxed">
                Read the same policy you accept at checkout. The content below is the
                published PDF — we display it here without editing the legal text.
              </p>
            </div>
            <div className="flex flex-row flex-wrap items-center gap-2 sm:gap-3 shrink-0">
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-11 rounded-full border-border/70 bg-background px-5 shadow-none"
              >
                <Link href="/">
                  <ArrowLeft className="size-4" />
                  Back to home
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                className="h-11 rounded-full px-5 font-semibold shadow-sm"
              >
                <Link href="/booking">
                  Continue booking
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,280px)_1fr] xl:grid-cols-[minmax(0,300px)_1fr] lg:gap-8">
            <aside className="space-y-4 lg:sticky lg:top-24">
              <Card className="rounded-2xl border-0 shadow-md ring-1 ring-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Scale className="size-4 shrink-0 text-primary" />
                    What&apos;s covered
                  </CardTitle>
                  <CardDescription>High-level topics in the document</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-2 pl-4 text-sm text-muted-foreground marker:text-primary/70">
                    {TOPICS.map((topic) => (
                      <li key={topic} className="leading-snug">
                        {topic}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border border-primary/15 bg-primary/[0.04] shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Bus className="size-4 shrink-0 text-primary" />
                    Before you confirm
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground leading-relaxed space-y-3">
                  <p>
                    When you click{' '}
                    <strong className="text-foreground font-medium">
                      Confirm &amp; Book
                    </strong>
                    , you&apos;ll be asked to acknowledge this policy. You can return to
                    this page anytime.
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-9 w-full rounded-full sm:w-auto"
                  >
                    <a href={BOOKING_POLICY_PDF_URL} download>
                      <Download className="size-4" />
                      Save a copy
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </aside>

            <Card className="overflow-hidden rounded-2xl border-0 p-0 shadow-lg ring-1 ring-border/60">
              <BookingPolicyDocumentViewer />
            </Card>
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Permanent link:{' '}
            <Link
              href={BOOKING_POLICY_PAGE_PATH}
              className="font-medium text-foreground/80 underline-offset-4 hover:underline"
            >
              {BOOKING_POLICY_PAGE_PATH}
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
