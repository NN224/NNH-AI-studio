"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, File } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { exportUsers } from "@/app/actions/admin/users";
import * as XLSX from "xlsx";
import Papa from "papaparse";

interface ExportDialogProps {
  selectedUserIds?: string[];
  trigger?: React.ReactNode;
}

const AVAILABLE_FIELDS = [
  { id: "id", label: "User ID", default: false },
  { id: "email", label: "Email", default: true },
  { id: "fullName", label: "Full Name", default: true },
  { id: "subscriptionTier", label: "Subscription", default: true },
  { id: "onboardingCompleted", label: "Onboarding Status", default: false },
  { id: "createdAt", label: "Created Date", default: true },
  { id: "updatedAt", label: "Updated Date", default: false },
  { id: "isSuspended", label: "Suspended", default: true },
  { id: "suspendedAt", label: "Suspended Date", default: false },
  { id: "suspensionReason", label: "Suspension Reason", default: false },
  { id: "isDeleted", label: "Deleted", default: false },
  { id: "deletedAt", label: "Deleted Date", default: false },
];

export function ExportDialog({ selectedUserIds, trigger }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<"csv" | "xlsx">("csv");
  const [selectedFields, setSelectedFields] = useState<string[]>(
    AVAILABLE_FIELDS.filter((f) => f.default).map((f) => f.id),
  );
  const [isExporting, setIsExporting] = useState(false);

  const handleFieldToggle = (fieldId: string, checked: boolean) => {
    if (checked) {
      setSelectedFields((prev) => [...prev, fieldId]);
    } else {
      setSelectedFields((prev) => prev.filter((id) => id !== fieldId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFields(AVAILABLE_FIELDS.map((f) => f.id));
    } else {
      setSelectedFields([]);
    }
  };

  const downloadFile = (data: Blob, filename: string) => {
    const url = window.URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (selectedFields.length === 0) {
      toast.error("Please select at least one field to export");
      return;
    }

    setIsExporting(true);

    try {
      const result = await exportUsers({
        format,
        fields: selectedFields,
        userIds: selectedUserIds,
      });

      if (result.success && result.data) {
        const { data, count } = result.data;

        const timestamp = new Date().toISOString().split("T")[0];
        const filename = `users-export-${timestamp}`;

        if (format === "csv") {
          // Generate CSV
          const csv = Papa.unparse(data);
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          downloadFile(blob, `${filename}.csv`);
        } else {
          // Generate Excel
          const worksheet = XLSX.utils.json_to_sheet(data);
          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

          // Auto-size columns
          const maxWidth = 50;
          const colWidths = Object.keys(data[0] || {}).map((key) => {
            const maxLength = Math.max(
              key.length,
              ...data.map((row) =>
                String(row[key] || "").length > maxWidth
                  ? maxWidth
                  : String(row[key] || "").length,
              ),
            );
            return { wch: maxLength + 2 };
          });
          worksheet["!cols"] = colWidths;

          // Generate buffer
          const excelBuffer = XLSX.write(workbook, {
            bookType: "xlsx",
            type: "array",
          });
          const blob = new Blob([excelBuffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          });
          downloadFile(blob, `${filename}.xlsx`);
        }

        toast.success(`Successfully exported ${count} user(s)`);
        setOpen(false);
      } else {
        toast.error(result.error || "Failed to export users");
      }
    } catch (error) {
      toast.error("An error occurred while exporting");
      console.error("Export error:", error);
    } finally {
      setIsExporting(false);
    }
  };

  const isAllSelected = selectedFields.length === AVAILABLE_FIELDS.length;
  const isSomeSelected =
    selectedFields.length > 0 &&
    selectedFields.length < AVAILABLE_FIELDS.length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export Users
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Export Users</DialogTitle>
          <DialogDescription>
            {selectedUserIds && selectedUserIds.length > 0
              ? `Export ${selectedUserIds.length} selected user(s) to CSV or Excel format.`
              : "Export all users to CSV or Excel format."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Format Selection */}
          <div className="space-y-2">
            <Label>Export Format</Label>
            <Select
              value={format}
              onValueChange={(value: "csv" | "xlsx") => setFormat(value)}
              disabled={isExporting}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">
                  <div className="flex items-center">
                    <File className="h-4 w-4 mr-2" />
                    CSV (Comma Separated Values)
                  </div>
                </SelectItem>
                <SelectItem value="xlsx">
                  <div className="flex items-center">
                    <FileSpreadsheet className="h-4 w-4 mr-2" />
                    Excel (XLSX)
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Field Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Select Fields to Export</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleSelectAll(!isAllSelected)}
                disabled={isExporting}
              >
                {isAllSelected ? "Deselect All" : "Select All"}
              </Button>
            </div>

            <div className="border rounded-lg p-4 space-y-3 max-h-[300px] overflow-y-auto">
              {AVAILABLE_FIELDS.map((field) => (
                <div key={field.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={field.id}
                    checked={selectedFields.includes(field.id)}
                    onCheckedChange={(checked) =>
                      handleFieldToggle(field.id, checked === true)
                    }
                    disabled={isExporting}
                  />
                  <Label
                    htmlFor={field.id}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {field.label}
                  </Label>
                </div>
              ))}
            </div>

            <p className="text-sm text-muted-foreground">
              {selectedFields.length} field
              {selectedFields.length !== 1 ? "s" : ""} selected
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isExporting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={isExporting || selectedFields.length === 0}
          >
            {isExporting ? (
              <>
                <Download className="h-4 w-4 mr-2 animate-bounce" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Export {format.toUpperCase()}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
