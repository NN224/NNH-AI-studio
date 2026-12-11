"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  createActionPlanReportAction,
  createAuditReportAction,
  createCategoryCheckReportAction,
  createEventSchemaReportAction,
  createMonthlyReportAction,
  createPostingPlanReportAction,
  createReviewAnalysisReportAction,
  createSchemaReportAction,
  createSearchTermsReportAction,
  deleteReportAction,
} from "@/app/actions/assistant-reports";
import type {
  AssistantReportDetail,
  AssistantReportSummary,
} from "@/app/data/assistant-reports";
import type { ReportKind } from "@/lib/assistant/reports/types";
import type { ChatReportsProps } from "../_components/chat/chat-interface";

type CreateReport = typeof createSchemaReportAction;

// One server action per kind in the catalogue; a kind without one cannot be created yet.
const CREATE_ACTIONS: Partial<Record<ReportKind, CreateReport>> = {
  schema: createSchemaReportAction,
  audit: createAuditReportAction,
  review_analysis: createReviewAnalysisReportAction,
  posting_plan: createPostingPlanReportAction,
  search_terms: createSearchTermsReportAction,
  categories: createCategoryCheckReportAction,
  monthly_report: createMonthlyReportAction,
  action_plan: createActionPlanReportAction,
  event_schema: createEventSchemaReportAction,
};

interface UseAssistantReportsInput {
  locationId: string;
  reports: AssistantReportSummary[];
  openReportId: string | null;
  openReport: AssistantReportDetail | null;
  aiQuota: ChatReportsProps["aiQuota"];
}

/** Reports live in the URL (?report=<id>), so the server loads the open one and the list. */
export function useAssistantReports({
  locationId,
  reports,
  openReportId,
  openReport,
  aiQuota,
}: UseAssistantReportsInput): ChatReportsProps {
  const t = useTranslations("assistant_reports");
  const router = useRouter();
  const pathname = usePathname();
  const [creatingKind, setCreatingKind] = useState<ReportKind | null>(null);
  const [, startTransition] = useTransition();

  // The card stays pending until the new report is the one in the URL.
  useEffect(() => {
    setCreatingKind(null);
  }, [openReportId]);

  const onOpen = useCallback(
    (reportId: string): void => {
      startTransition(() => {
        router.push(`${pathname}?report=${reportId}`, { scroll: false });
      });
    },
    [pathname, router],
  );

  const onClose = useCallback((): void => {
    if (openReportId === null) return;
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  }, [openReportId, pathname, router]);

  const onCreate = useCallback(
    (kind: ReportKind): void => {
      const create = CREATE_ACTIONS[kind];
      if (create === undefined) return;
      setCreatingKind(kind);
      void create({ locationId })
        .then((result) => {
          if (!result.success || result.data === undefined) {
            setCreatingKind(null);
            toast.error(result.error ?? t("create_failed"));
            return;
          }
          onOpen(result.data.id);
        })
        .catch(() => {
          setCreatingKind(null);
          toast.error(t("create_failed"));
        });
    },
    [locationId, onOpen, t],
  );

  const onDelete = useCallback(
    async (reportId: string): Promise<void> => {
      const result = await deleteReportAction({ reportId });
      if (!result.success) {
        toast.error(result.error ?? t("delete_failed"));
        return;
      }
      toast.success(t("deleted"));
      startTransition(() => {
        if (reportId === openReportId) {
          router.push(pathname, { scroll: false });
        } else {
          router.refresh();
        }
      });
    },
    [openReportId, pathname, router, t],
  );

  return useMemo(
    () => ({
      list: reports,
      openId: openReportId,
      open: openReport,
      onOpen,
      onClose,
      onDelete,
      onCreate,
      creatingKind,
      aiQuota,
    }),
    [
      reports,
      openReportId,
      openReport,
      onOpen,
      onClose,
      onDelete,
      onCreate,
      creatingKind,
      aiQuota,
    ],
  );
}
