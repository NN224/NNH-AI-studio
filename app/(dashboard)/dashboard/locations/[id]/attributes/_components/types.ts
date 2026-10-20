import type {
  AttributeMetadata,
  LocationAttribute,
  AttributeGroup,
} from "@/app/actions/attributes";

export type { AttributeMetadata, LocationAttribute, AttributeGroup };

export type GroupCategory =
  | "highlights"
  | "planning"
  | "dining"
  | "payments"
  | "amenities"
  | "parking"
  | "accessibility"
  | "other";

export type TriStateBool = boolean | null;

export type AttributeItemValue = TriStateBool | string | string[];

export interface AttributePayloadItem {
  name: string;
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  values?: Array<string | boolean>;
  repeatedEnumValue?: {
    setValues?: string[];
    unsetValues?: string[];
  };
  uriValues?: Array<{ uri: string }>;
  unset?: boolean;
}

export interface AttributeItemState {
  metadata: AttributeMetadata;
  existingValue: LocationAttribute | null;
  currentValue: AttributeItemValue;
  isSet: boolean;
  isModified: boolean;
}
