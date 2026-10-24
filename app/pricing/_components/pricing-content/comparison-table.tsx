"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Translate, CompareCell } from "./pricing-content-shared";
import { CompareCellView } from "./compare-cell-view";

interface CompareRow {
  labelKey: string;
  cells: [CompareCell, CompareCell, CompareCell];
}

export function ComparisonTable({
  t,
  tp,
}: {
  t: Translate;
  tp: Translate;
}): React.ReactElement {
  const rows: CompareRow[] = [
    {
      labelKey: "compare_locations",
      cells: ["1", tp("per_location"), t("compare_unlimited")],
    },
    {
      labelKey: "compare_ai_replies",
      cells: [t("compare_limited"), true, true],
    },
    {
      labelKey: "compare_auto_sync",
      cells: [t("compare_daily"), t("compare_hourly"), t("compare_hourly")],
    },
    {
      labelKey: "compare_manual_sync",
      cells: [
        t("compare_manual_sync_free"),
        t("compare_manual_sync_pro"),
        t("compare_manual_sync_pro"),
      ],
    },
    {
      labelKey: "compare_support",
      cells: [false, t("compare_priority"), t("compare_dedicated")],
    },
    { labelKey: "compare_white_label", cells: [false, false, true] },
    { labelKey: "compare_api", cells: [false, false, true] },
  ];

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="px-4 py-4 text-sm">
            {t("compare_feature")}
          </TableHead>
          <TableHead className="px-4 py-4 text-center text-sm font-semibold text-foreground">
            {tp("free")}
          </TableHead>
          <TableHead className="px-4 py-4 text-center text-sm font-semibold text-foreground">
            {tp("pro")}
          </TableHead>
          <TableHead className="px-4 py-4 text-center text-sm font-semibold text-foreground">
            {tp("agency")}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.labelKey}>
            <TableCell className="px-4 py-4">
              <span className="inline-flex items-center gap-2">
                <span>{t(row.labelKey)}</span>
                {(row.labelKey === "compare_white_label" ||
                  row.labelKey === "compare_api") && (
                  <Badge variant="outline" className="text-2xs">
                    {t("coming_soon")}
                  </Badge>
                )}
              </span>
            </TableCell>
            {row.cells.map((cell, index) => (
              <TableCell key={index} className="px-4 py-4 text-center">
                <CompareCellView cell={cell} accent={index === 1} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
