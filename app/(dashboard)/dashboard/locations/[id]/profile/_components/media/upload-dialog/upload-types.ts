export type UploadCategory =
  | "ADDITIONAL"
  | "INTERIOR"
  | "EXTERIOR"
  | "FOOD_AND_DRINK"
  | "MENU"
  | "AT_WORK"
  | "TEAMS";

export interface QueueItem {
  id: string;
  file: File;
  previewUrl: string;
  status:
    | "pending"
    | "resizing"
    | "uploading"
    | "success"
    | "processing"
    | "error";
  error?: string;
  category: UploadCategory;
  description: string;
}
