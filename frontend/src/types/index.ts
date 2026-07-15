export type ProjectStatus = "Active" | "In Design" | "Archived";
export type ResultStatus = "Pending" | "Approved";

export enum LogframeNodeType {
  GOAL = "GOAL",
  OUTCOME = "OUTCOME",
  OUTPUT = "OUTPUT",
  ACTIVITY = "ACTIVITY"
}

export enum IndicatorDataType {
  NUMBER = "NUMBER",
  PERCENTAGE = "PERCENTAGE",
  BOOLEAN = "BOOLEAN",
  CURRENCY = "CURRENCY",
  QUALITATIVE = "QUALITATIVE",
  RATIO = "RATIO"
}

export enum IndicatorDirection {
  INCREASING = "INCREASING",
  DECREASING = "DECREASING"
}

export interface Project {
  id: string;
  code: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  status: string;
  budget?: number;
  divisions?: string[];
  mainContact?: string;
  latitude?: number;
  longitude?: number;
  locations?: Array<{
    region: string;
    city?: string;
    woreda?: string;
    kebele?: string;
  }>;
  donors?: string[];
  sectors?: string[];
  implementingPartners?: string[];
  indicatorCount?: number;
  activityCount?: number;
  progress?: number;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface LogframeNode {
  id: string;
  projectId: string;
  parentId: string | null;
  type: LogframeNodeType;
  code?: string;
  title: string;
  order: number;
  unit?: "NUMBER" | "PERCENTAGE" | "EVENT";
  targetValue?: number;
  actualValue?: number;
  children: LogframeNode[];
  indicators: Indicator[];
  disaggregations?: ActivityDisaggregation[];
  metadata?: Record<string, any>;
}

export interface ActivityDisaggregation {
  id: string;
  nodeId: string;
  type: string; // GENDER, AGE, DISABILITY
  category: string; // MALE, FEMALE, <30, >30, VISUAL, etc.
  value: number;
}

export interface Indicator {
  id: string;
  nodeId: string;
  name: string;
  description?: string;
  dataType: IndicatorDataType | string;
  direction: IndicatorDirection;
  baselineValue?: number;
  targetValue?: number;
  unit?: string;
  frequency?: string;
  results: IndicatorResult[];
  metadata?: {
    baselineDate?: string;
    progressCumulativeRelation?: string;
    dataEntryInput?: string;
    disaggregations?: boolean;
    targets?: Array<{ date: string; value: number; variation?: string }>;
    assignee?: string;
    dataSources?: string;
    collectionMethods?: string;
    risks?: string;
    linkCustomForm?: boolean;
    selectedFormId?: string;
    linkIndicators?: boolean;
    [key: string]: any;
  };
}

export interface IndicatorResult {
  id: string;
  indicatorId: string;
  periodStartDate: string;
  periodEndDate: string;
  actualValue: number;
  disaggregatedValues?: Record<string, number>;
  comment?: string;
  metadata?: Record<string, any>;
}

export interface Permission {
  id: string;
  name: string;
  description?: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: Permission[];
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  isActive: boolean;
  roleId?: string;
  role?: Role;
  createdAt: string;
  updatedAt: string;
}

export interface SystemListItem {
  id?: string;
  name: string;
  icon?: string | null;
  color?: string | null;
  numericValue?: number | null;
  abbreviation?: string | null;
}

export interface SystemList {
  id: string;
  name: string;
  isDisaggregation: boolean;
  hasIcon: boolean;
  hasColor: boolean;
  hasNumericValue: boolean;
  hasAbbreviation: boolean;
  items: SystemListItem[];
  createdAt: string;
  updatedAt: string;
}

export type FormStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type RecordStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface FormField {
  id: string;
  type: string;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  config?: Record<string, any>;
  order: number;
}

export interface FormSection {
  id: string;
  title: string;
  order: number;
  fields: FormField[];
}

export interface FormDefinition {
  id: string;
  title: string;
  description?: string;
  sections: FormSection[];
  status: FormStatus;
  projectId?: string;
  project?: Project;
  tags?: string[];
  labels?: {
    singular: string;
    plural: string;
  };
  assignQrCode?: boolean;
  showInMainMenu?: boolean;
  metadata?: Record<string, any>;
  shareSlug?: string;
  shareConfig?: {
    successTitle: string;
    successDescription: string;
    isPublic: boolean;
    internalPermissions?: Array<{
      id: string;
      type: "USER" | "PROJECT" | "DIVISION" | "PROFILE";
      name: string;
      rights: "GUEST" | "EDITOR" | "ADMIN";
      isConfidential: boolean;
      allowMobile: boolean;
    }>;
  };
  recordCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface FormRecord {
  id: string;
  formId: string;
  form?: FormDefinition;
  projectId?: string;
  project?: Project;
  data: Record<string, any>;
  submittedById?: string;
  submittedBy?: User;
  status: RecordStatus;
  createdAt: string;
  updatedAt: string;
}
export interface LogframeComment {
  id: string;
  nodeId: string;
  content: string;
  userId: string;
  user?: User;
  createdAt: string;
  updatedAt: string;
}

export interface Report {
  id: string;
  title: string;
  dataset: string;
  outputType: string;
  metadata?: Record<string, any>;
  createdById?: string;
  createdBy?: User;
  createdAt: string;
  updatedAt: string;
}

export type AttachmentType = "FILE" | "LINK" | "IMAGE";

export interface Attachment {
  id: string;
  name: string;
  type: AttachmentType;
  url: string;
  mimeType?: string;
  size?: number;
  projectId?: string;
  project?: Project;
  nodeId?: string;
  node?: { id: string; title: string };
  uploadedById?: string;
  uploadedBy?: User;
  createdAt: string;
}

export interface AttendanceRecord {
   id: string;
   nodeId: string;
   no: number;
   name: string;
   gender: string;
   age: number;
   disabilityStatus: string;
   responsibility: string;
   email: string;
   phone: string;
   organization: string;
   signature?: string;
   remark?: string;
   createdAt: string;
   updatedAt: string;
}
