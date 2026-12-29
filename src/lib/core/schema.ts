import { z } from "zod";

export const DOMAIN_KEYS = [
  "web_development",
  "brand_ui_ux",
  "video_motion",
  "mobile_saas",
  "copywriting_automation",
] as const;

export const DomainKeySchema = z.enum(DOMAIN_KEYS);
export type DomainKey = z.infer<typeof DomainKeySchema>;

export const AUDIT_STATUSES = ["Confirmed", "Unclear", "Missing"] as const;
export const AuditStatusSchema = z.enum(AUDIT_STATUSES);
export type AuditStatus = z.infer<typeof AuditStatusSchema>;

export const PROVENANCES = [
  "Confirmed (AI)",
  "Confirmed (Manual)",
  "Confirmed (Follow-Up)",
  "Unverified Quote",
  "Needs Clarification",
  "Not Provided",
] as const;
export const ProvenanceSchema = z.enum(PROVENANCES);
export type Provenance = z.infer<typeof ProvenanceSchema>;

export const REWORK_RISKS = ["High", "Medium", "Low"] as const;
export const ReworkRiskSchema = z.enum(REWORK_RISKS);
export type ReworkRisk = z.infer<typeof ReworkRiskSchema>;

export const QUESTION_PRIORITIES = ["Blocker", "Clarification"] as const;
export const QuestionPrioritySchema = z.enum(QUESTION_PRIORITIES);
export type QuestionPriority = z.infer<typeof QuestionPrioritySchema>;

export const QuoteSourceSchema = z.enum(["original", "followup", "manual"]);
export type QuoteSource = z.infer<typeof QuoteSourceSchema>;

export const QuoteSpanSchema = z.object({
  startIndex: z.number().int().min(0),
  endIndex: z.number().int().min(0),
  source: QuoteSourceSchema,
});
export type QuoteSpan = z.infer<typeof QuoteSpanSchema>;

export const AuditItemSchema = z.object({
  id: z.string().min(1),
  dimensionId: z.string().min(1),
  dimension: z.string().min(1),
  status: AuditStatusSchema,
  summary: z.string(),
  verbatimQuote: z.string(),
  quoteVerified: z.boolean(),
  quoteSpan: QuoteSpanSchema.nullable(),
  riskExplanation: z.string(),
  reworkRisk: ReworkRiskSchema,
  isBlocker: z.boolean(),
  suggestedOptions: z.array(z.string()).max(4),
  provenance: ProvenanceSchema,
  detectedVagueTerms: z.array(z.string()),
  updatedInRound: z.number().int().min(0).optional(),
  wasAutoCaught: z.boolean().optional(),
});
export type AuditItem = z.infer<typeof AuditItemSchema>;

export const BriefFieldSchema = z.object({
  id: z.string().min(1),
  dimensionId: z.string().optional(),
  label: z.string().min(1),
  value: z.string(),
  provenance: ProvenanceSchema,
  quoteVerified: z.boolean(),
  verbatimQuote: z.string(),
  quoteSpan: QuoteSpanSchema.nullable(),
});
export type BriefField = z.infer<typeof BriefFieldSchema>;

export const DeliverableItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  confirmed: z.boolean(),
  checked: z.boolean(),
  provenance: ProvenanceSchema,
});
export type DeliverableItem = z.infer<typeof DeliverableItemSchema>;

export const OutOfScopeItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  enabled: z.boolean(),
  reason: z.string(),
});
export type OutOfScopeItem = z.infer<typeof OutOfScopeItemSchema>;

export const ClientQuestionSchema = z.object({
  id: z.string().min(1),
  dimensionId: z.string().optional(),
  priority: QuestionPrioritySchema,
  question: z.string().min(1),
  options: z.array(z.string()).max(4),
  includeInReply: z.boolean(),
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const VerificationSummarySchema = z.object({
  totalQuotedItems: z.number().int().min(0),
  verifiedQuotes: z.number().int().min(0),
  unverifiedQuotes: z.number().int().min(0),
  lexiconTermsCaught: z.array(z.string()),
});
export type VerificationSummary = z.infer<typeof VerificationSummarySchema>;

export const PrunedDimensionSchema = z.object({
  id: z.string(),
  label: z.string(),
  domain: DomainKeySchema,
  reason: z.string(),
});
export type PrunedDimension = z.infer<typeof PrunedDimensionSchema>;

export const AnalysisResultSchema = z.object({
  projectTitle: z.string().min(1),
  detectedDomain: DomainKeySchema,
  detectedDomainLabel: z.string().min(1),
  analysisMode: z.enum(["gemini", "fallback"]),
  modelUsed: z.string().optional(),
  fallbackReason: z.string().optional(),
  extractedTranscript: z.string(),
  followUpTranscript: z.string(),
  activeDimensions: z.array(z.string()),
  prunedDimensions: z.array(PrunedDimensionSchema),
  auditItems: z.array(AuditItemSchema),
  briefFields: z.array(BriefFieldSchema),
  deliverablesChecklist: z.array(DeliverableItemSchema),
  outOfScopeShield: z.array(OutOfScopeItemSchema),
  clientQuestions: z.array(ClientQuestionSchema),
  verificationSummary: VerificationSummarySchema,
  analyzedAt: z.string(),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

/**
 * Strict schema passed to Gemini via z.toJSONSchema() for structured JSON output.
 * Intentionally flat and free of transforms so JSON Schema conversion stays clean.
 */
export const ModelAuditItemSchema = z.object({
  dimensionId: z.string().describe("Exact ID from the provided active dimensions list."),
  dimension: z.string().describe("Human-readable dimension label."),
  status: AuditStatusSchema.describe(
    "Confirmed ONLY if explicitly specified with an exact verbatim quote. Unclear if vague/ambiguous. Missing if omitted."
  ),
  summary: z
    .string()
    .describe("Concise factual summary. Strictly 'To be confirmed' when Missing."),
  verbatimQuote: z
    .string()
    .describe("Exact substring copied character-for-character from client input. Empty string if Missing."),
  riskExplanation: z
    .string()
    .describe("Expectation gap or scope-creep risk if Unclear or Missing; empty string if Confirmed."),
  isBlocker: z.boolean().describe("True if quoting without resolving this causes severe rework or dispute."),
  suggestedOptions: z
    .array(z.string())
    .describe("2 to 3 short A/B/C client-friendly choices to resolve Unclear/Missing dimensions."),
});

export const ModelAnalysisPayloadSchema = z.object({
  projectTitle: z.string().describe("Short factual project title derived from the request."),
  detectedDomain: DomainKeySchema.describe("Best matching project domain key."),
  extractedTranscript: z
    .string()
    .describe("If an image or PDF was attached, faithful verbatim transcription of all text visible. Otherwise echo the provided text."),
  auditItems: z
    .array(ModelAuditItemSchema)
    .describe("One audit item per active dimension in the detected domain."),
  deliverables: z
    .array(z.string())
    .describe("ONLY deliverables explicitly confirmed in the client text. Never invent extras."),
  outOfScopeExtras: z
    .array(z.string())
    .describe("Common adjacent extras NOT confirmed in the text (e.g., SEO, copywriting, paid stock assets, ongoing maintenance)."),
  clientQuestions: z
    .array(
      z.object({
        dimensionId: z.string(),
        priority: QuestionPrioritySchema,
        question: z.string(),
        options: z.array(z.string()),
      })
    )
    .describe("Clarifying questions prioritized by Blockers first."),
});
export type ModelAnalysisPayload = z.infer<typeof ModelAnalysisPayloadSchema>;

export const ModelFollowUpResolutionSchema = z.object({
  resolutions: z.array(
    z.object({
      dimensionId: z.string().describe("Dimension ID from the existing audit items."),
      status: AuditStatusSchema.describe("New status strictly supported by the follow-up message."),
      summary: z.string().describe("Factual summary combining newly answered info."),
      verbatimQuote: z
        .string()
        .describe("Exact substring copied character-for-character from the follow-up message."),
      riskExplanation: z
        .string()
        .describe("Updated expectation gap risk, or empty string if Confirmed."),
    })
  ),
  newDeliverables: z
    .array(z.string())
    .describe("Newly confirmed deliverables explicitly stated in the follow-up message."),
});
export type ModelFollowUpResolution = z.infer<typeof ModelFollowUpResolutionSchema>;

export const FollowUpDiffSchema = z.object({
  previousScore: z.number().int().min(0).max(100),
  newScore: z.number().int().min(0).max(100),
  resolvedDimensions: z.array(z.string()),
  updatedDimensions: z.array(z.string()),
  blockersRemaining: z.number().int().min(0),
  summaryText: z.string(),
});
export type FollowUpDiff = z.infer<typeof FollowUpDiffSchema>;

export const ReadinessMetricsSchema = z.object({
  score: z.number().int().min(0).max(100),
  confirmedCount: z.number().int().min(0),
  unclearCount: z.number().int().min(0),
  missingCount: z.number().int().min(0),
  totalDimensions: z.number().int().min(0),
  unresolvedBlockers: z.number().int().min(0),
  gate: z.enum(["do_not_quote", "almost_ready", "safe_to_quote"]),
  gateLabel: z.string(),
  gateDetail: z.string(),
});
export type ReadinessMetrics = z.infer<typeof ReadinessMetricsSchema>;

export const SessionSnapshotSchema = z.object({
  id: z.string(),
  versionLabel: z.string(),
  reason: z.string(),
  timestamp: z.string(),
  score: z.number().int().min(0).max(100),
  analysis: AnalysisResultSchema,
});
export type SessionSnapshot = z.infer<typeof SessionSnapshotSchema>;

export const PersistedSessionSchema = z.object({
  schemaVersion: z.literal(1),
  rawInput: z.string(),
  piiMasked: z.boolean(),
  analysis: AnalysisResultSchema.nullable(),
  lastDiff: FollowUpDiffSchema.nullable(),
  history: z.array(SessionSnapshotSchema),
  savedAt: z.string(),
});
export type PersistedSession = z.infer<typeof PersistedSessionSchema>;

export const WorkspaceTabSchema = z.enum(["audit", "brief", "reply"]);
export type WorkspaceTab = z.infer<typeof WorkspaceTabSchema>;

export const ProjectRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  clientName: z.string(),
  pinned: z.boolean(),
  archived: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  rawInput: z.string(),
  piiMasked: z.boolean(),
  maskHandles: z.boolean(),
  selectedSampleId: z.string().nullable(),
  analysis: AnalysisResultSchema.nullable(),
  lastDiff: FollowUpDiffSchema.nullable(),
  history: z.array(SessionSnapshotSchema),
  followUpRound: z.number().int().min(0),
  activeTab: WorkspaceTabSchema,
});
export type ProjectRecord = z.infer<typeof ProjectRecordSchema>;

export const WorkspaceStateSchema = z.object({
  schemaVersion: z.literal(2),
  activeProjectId: z.string().min(1),
  projects: z.array(ProjectRecordSchema).min(1),
  savedAt: z.string(),
});
export type WorkspaceState = z.infer<typeof WorkspaceStateSchema>;

/** API Request Validation Schemas */
export const MAX_TEXT_CHARS = 20_000;
export const MAX_FOLLOWUP_CHARS = 10_000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AnalyzeAttachmentSchema = z.object({
  name: z.string().min(1).max(200),
  mimeType: z.enum(["image/png", "image/jpeg", "image/webp", "application/pdf"]),
  base64Data: z.string().min(1).max(7_000_000), // ~5MB binary base64-encoded
});
export type AnalyzeAttachment = z.infer<typeof AnalyzeAttachmentSchema>;

export const AnalyzeRequestSchema = z.object({
  text: z.string().max(MAX_TEXT_CHARS).default(""),
  preferredDomain: DomainKeySchema.optional(),
  attachment: AnalyzeAttachmentSchema.optional(),
});

export const ResolveFollowUpRequestSchema = z.object({
  currentAnalysis: AnalysisResultSchema,
  followUpText: z.string().min(1).max(MAX_FOLLOWUP_CHARS),
  roundNumber: z.number().int().min(1).max(20).optional(),
});
