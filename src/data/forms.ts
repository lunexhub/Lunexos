/**
 * Form builder types (aligned with gold-recruit).
 * FormDefinition uses a flat fields array; conversion to/from FormTemplate (sections) is in lib/formConversion.
 */

/** Candidate keys that can be filled from form answers. */
export type CandidateFieldKey =
  | "firstName"
  | "lastName"
  | "dateOfBirth"
  | "nationality"
  | "idNumber"
  | "passportNumber"
  | "passportExpiry"
  | "phone"
  | "email"
  | "whatsapp"
  | "address"
  | "emergencyContact"
  | "emergencyPhone"
  | "destination"
  | "jobCategory"
  | "notes";

export const CANDIDATE_FIELD_OPTIONS: { value: CandidateFieldKey; label: string }[] = [
  { value: "firstName", label: "First name" },
  { value: "lastName", label: "Last name" },
  { value: "dateOfBirth", label: "Date of birth" },
  { value: "nationality", label: "Nationality" },
  { value: "idNumber", label: "ID number" },
  { value: "passportNumber", label: "Passport number" },
  { value: "passportExpiry", label: "Passport expiry" },
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "address", label: "Address" },
  { value: "emergencyContact", label: "Emergency contact" },
  { value: "emergencyPhone", label: "Emergency phone" },
  { value: "destination", label: "Destination" },
  { value: "jobCategory", label: "Job category" },
  { value: "notes", label: "Notes" },
];

export type FormStatus = "draft" | "active";

export type FieldWidth = "full" | "half" | "third";

export type TextAlignment = "left" | "center" | "right";
export type FontSize = "sm" | "md" | "lg" | "xl";
export type TextColor = "default" | "muted" | "gold" | "danger";

export interface TextFormatting {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: TextAlignment;
  size?: FontSize;
  color?: TextColor;
}

export type FormFieldType =
  | "text"
  | "longText"
  | "number"
  | "email"
  | "phone"
  | "date"
  | "dropdown"
  | "radio"
  | "checkboxes"
  | "skillMatrix"
  | "signature"
  | "fileUpload"
  | "image"
  | "price"
  | "sectionHeading"
  | "paragraph"
  | "divider"
  | "terms";

/** 12-column grid layout: row index and span (1–12). Column start is derived from order within row. */
export interface FieldLayout {
  row: number;
  colSpan: number;
}

export interface BaseField {
  id: string;
  type: FormFieldType;
  /** Grid position for builder and user form. colSpan 1–12; row ≥ 0. */
  layout?: FieldLayout;
}

export interface LabeledFieldConfig {
  label: string;
  labelFormatting?: TextFormatting;
  candidateFieldKey?: CandidateFieldKey;
  /** Optional key of a column from an attached ColumnTemplate (templet). */
  columnKey?: string;
}

export interface RequiredConfig {
  required?: boolean;
}

export interface WidthConfig {
  width?: FieldWidth;
}

export interface PlaceholderConfig {
  placeholder?: string;
}

export interface OptionsConfig {
  options: { id: string; label: string }[];
}

export interface LayoutConfig {
  columns: 1 | 2 | 3 | 4;
}

export interface DateFieldConfig extends LabeledFieldConfig, RequiredConfig {
  includeExpiry?: boolean;
}

export interface CheckboxGroupConfig extends LabeledFieldConfig, RequiredConfig, LayoutConfig {
  items: { id: string; label: string }[];
}

export interface SkillMatrixGroup {
  id: string;
  name: string;
  skills: { id: string; label: string }[];
}

export interface SkillMatrixConfig extends RequiredConfig, LayoutConfig {
  label?: string;
  labelFormatting?: TextFormatting;
  groups: SkillMatrixGroup[];
}

export interface SignatureConfig {
  label: string;
  includeFullName?: boolean;
  includeDate?: boolean;
}

export interface FileUploadConfig extends LabeledFieldConfig, RequiredConfig {
  acceptedTypes: "pdf" | "images" | "any";
}

export interface ImageFieldConfig extends LabeledFieldConfig, RequiredConfig {
  placeholder?: string;
  accept?: "image/*" | "image/png" | "image/jpeg" | "image/webp";
}

export interface PriceFieldConfig extends LabeledFieldConfig, RequiredConfig, PlaceholderConfig {
  currency?: string;
  min?: number;
  max?: number;
}

export interface SectionHeadingConfig {
  heading: string;
  headingFormatting?: TextFormatting;
  subheading?: string;
  showDivider?: boolean;
}

export interface ParagraphConfig {
  content: string;
  formatting?: TextFormatting;
}

export interface DividerConfig {
  style: "solid" | "dashed" | "double";
  label?: string;
  forOfficeUseOnly?: boolean;
}

export interface TermsConfig {
  content: string;
  formatting?: TextFormatting;
  requireAgreement?: boolean;
  agreementLabel?: string;
}

export type TemplatePrimaryDestination = "person" | "organisation" | "programme" | "standalone";

export interface TemplateDestinationConfig {
  primary: TemplatePrimaryDestination;
  /** Optional default pipeline name or key for analytics; label only in mock layer. */
  pipelineName?: string;
  /** Optional default stage name to move a Person into when applying submissions. */
  pipelineStage?: string;
  /** Optional programme/course id that submissions should link to. */
  programmeId?: string;
  /** Optional tags to attach on created/updated records (e.g. source:intake-form). */
  tags?: string[];
}

export type FormField =
  | (BaseField &
      (
        | {
            type: "text" | "longText" | "number" | "email" | "phone";
            config: LabeledFieldConfig &
              RequiredConfig &
              PlaceholderConfig &
              WidthConfig;
          }
        | { type: "image"; config: ImageFieldConfig }
        | { type: "price"; config: PriceFieldConfig }
        | { type: "date"; config: DateFieldConfig }
        | {
            type: "dropdown" | "radio";
            config: LabeledFieldConfig & RequiredConfig & OptionsConfig;
          }
        | { type: "checkboxes"; config: CheckboxGroupConfig }
        | { type: "skillMatrix"; config: SkillMatrixConfig }
        | { type: "signature"; config: SignatureConfig }
        | { type: "fileUpload"; config: FileUploadConfig }
        | { type: "sectionHeading"; config: SectionHeadingConfig }
        | { type: "paragraph"; config: ParagraphConfig }
        | { type: "divider"; config: DividerConfig }
        | { type: "terms"; config: TermsConfig }
      ));

export interface FormDefinition {
  id: string;
  name: string;
  description?: string;
  titleFormatting?: TextFormatting;
  descriptionFormatting?: TextFormatting;
  fields: FormField[];
  status: FormStatus;
  lastEdited: string;
  sectionsCount: number;
  /** Optional ColumnTemplate (templet) this form is attached to. */
  columnTemplateId?: string;
  destination?: TemplateDestinationConfig;
}
