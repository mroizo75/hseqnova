import {
  ALL_ISO_CLAUSES,
  ISO_PHASES,
  type IsoClause,
  type IsoEvidenceKey,
  type IsoPhaseId,
} from "@/features/iso/lib/clauses";

export type IsoCoverageLevel = "covered" | "partial" | "missing";

export type IsoEvidenceSnapshot = {
  contextCount: number;
  contextWithRelevanceCount: number;
  riskCompleteCount: number;
  environmentalAspectCount: number;
  environmentalAspectCompleteCount: number;
  lifecycleRecordedCount: number;
  assetCount: number;
  assetInspectionCount: number;
  environmentModuleOn: boolean;
  interestedPartyCount: number;
  hasScope: boolean;
  scopeApproved: boolean;
  hasQualityScope: boolean;
  policyPublished: boolean;
  policyAcknowledged: boolean;
  hasQualityPolicy: boolean;
  orgNodeCount: number;
  consultationCount: number;
  riskAssessmentCount: number;
  riskWithControlsCount: number;
  opportunityCount: number;
  legalRequirementCount: number;
  evaluatedLegalCount: number;
  objectiveCount: number;
  expiredTrainingCount: number;
  trainingRecordCount: number;
  documentCount: number;
  inspectionCount: number;
  hasRams: boolean;
  hasCoshh: boolean;
  changeCount: number;
  contractorCount: number;
  fireDrillInYear: boolean;
  fireAssessment: boolean;
  completedAuditCount: number;
  auditWithIsoClauses: boolean;
  auditCovers45001: boolean;
  auditCovers9001: boolean;
  auditCovers14001: boolean;
  completedReviewCount: number;
  incidentCount: number;
  nearMissCount: number;
  whistleblowingCount: number;
  actionsWithEffectiveness: number;
  openActionCount: number;
  processCount: number;
  customerFeedbackCount: number;
  approvedClauseKeys: string[];
  documentControlAdequate: boolean;
  excludeDesign: boolean;
  excludeDesignJustified: boolean;
};

export type IsoClauseStatus = {
  clause: IsoClause;
  level: IsoCoverageLevel;
  detail: string;
};

export type IsoPhaseProgress = {
  id: IsoPhaseId;
  title: string;
  gain: string;
  completeCount: number;
  totalCount: number;
  status: "complete" | "current" | "upcoming";
  next: IsoClauseStatus | null;
  clauses: IsoClauseStatus[];
};

export type IsoJourney = {
  mode: "wizard" | "steady";
  phases: IsoPhaseProgress[];
  nextStep: IsoClauseStatus | null;
  coveredCount: number;
  totalCount: number;
  percent: number;
};

function levelFor(covered: boolean, partial: boolean): IsoCoverageLevel {
  if (covered) return "covered";
  if (partial) return "partial";
  return "missing";
}

export function evaluateEvidenceKey(
  key: IsoEvidenceKey,
  snap: IsoEvidenceSnapshot,
): { level: IsoCoverageLevel; detail: string } {
  switch (key) {
    case "context":
      return {
        level: levelFor(snap.contextWithRelevanceCount >= 2, snap.contextCount > 0),
        detail:
          snap.contextWithRelevanceCount >= 2
            ? `${snap.contextWithRelevanceCount} context issues with relevance recorded`
            : snap.contextCount > 0
              ? "Write why each context issue matters"
              : "No context issues recorded",
      };
    case "interestedParties":
      return {
        level: levelFor(snap.interestedPartyCount >= 2, snap.interestedPartyCount > 0),
        detail:
          snap.interestedPartyCount > 0
            ? `${snap.interestedPartyCount} interested parties`
            : "No interested parties recorded",
      };
    case "scope":
      return {
        level: levelFor(snap.scopeApproved, snap.hasScope),
        detail: snap.scopeApproved
          ? "Scope approved"
          : snap.hasScope
            ? "Scope drafted — needs approval"
            : "OH&S / QMS scope not written",
      };
    case "policy":
      return {
        level: levelFor(snap.policyPublished, false),
        detail: snap.policyPublished ? "Health and safety policy published" : "Publish the written policy",
      };
    case "qualityPolicy":
      return {
        level: levelFor(snap.hasQualityPolicy || snap.hasQualityScope, snap.policyPublished),
        detail: snap.hasQualityPolicy || snap.hasQualityScope
          ? "Quality policy or quality scope is on file"
          : "Add a quality policy section or controlled document",
      };
    case "roles":
      return {
        level: levelFor(snap.orgNodeCount >= 2, snap.orgNodeCount > 0),
        detail:
          snap.orgNodeCount > 0
            ? `${snap.orgNodeCount} roles on the organisation chart`
            : "Organisation chart is empty",
      };
    case "consultation":
      return {
        level: levelFor(snap.consultationCount > 0, false),
        detail:
          snap.consultationCount > 0
            ? `${snap.consultationCount} consultation meetings`
            : "Record the first consultation meeting",
      };
    case "risks":
      return {
        level: levelFor(snap.riskCompleteCount > 0, snap.riskAssessmentCount > 0),
        detail:
          snap.riskCompleteCount > 0
            ? `${snap.riskCompleteCount} risks with groups, controls and an owner`
            : snap.riskAssessmentCount > 0
              ? "Add who might be harmed, the existing controls and an owner"
              : "Record the first risk assessment",
      };
    case "opportunities":
      return {
        level: levelFor(snap.opportunityCount > 0, snap.riskAssessmentCount > 0),
        detail:
          snap.opportunityCount > 0
            ? `${snap.opportunityCount} opportunities recorded`
            : "Add at least one OH&S or quality opportunity",
      };
    case "legalRegister":
      return {
        level: levelFor(snap.legalRequirementCount >= 3, snap.legalRequirementCount > 0),
        detail:
          snap.legalRequirementCount > 0
            ? `${snap.legalRequirementCount} legal / other requirements`
            : "Start the legal register",
      };
    case "complianceEvaluation":
      return {
        level: levelFor(
          snap.legalRequirementCount > 0 && snap.evaluatedLegalCount === snap.legalRequirementCount,
          snap.evaluatedLegalCount > 0,
        ),
        detail:
          snap.legalRequirementCount === 0
            ? "Add legal requirements first"
            : `${snap.evaluatedLegalCount} of ${snap.legalRequirementCount} evaluated`,
      };
    case "objectives":
      return {
        level: levelFor(snap.objectiveCount > 0, false),
        detail: snap.objectiveCount > 0 ? `${snap.objectiveCount} objectives` : "Set the first measurable objective",
      };
    case "competence":
      return {
        level: levelFor(snap.trainingRecordCount > 0 && snap.expiredTrainingCount === 0, snap.trainingRecordCount > 0),
        detail:
          snap.trainingRecordCount === 0
            ? "No training records"
            : snap.expiredTrainingCount > 0
              ? `${snap.expiredTrainingCount} expired training records`
              : "Competence records are current",
      };
    case "awareness":
      return {
        level: levelFor(snap.policyAcknowledged, snap.policyPublished),
        detail: snap.policyAcknowledged
          ? "Employees have been notified of the policy"
          : "Notify employees of the current policy",
      };
    case "communication":
      return {
        level: levelFor(snap.interestedPartyCount > 0 && snap.policyPublished, snap.policyPublished),
        detail: snap.interestedPartyCount > 0
          ? "Interested-party communication methods recorded"
          : "Record how you communicate OH&S information",
      };
    case "documents":
      return {
        level: levelFor(snap.documentControlAdequate, snap.documentCount > 0),
        detail: snap.documentControlAdequate
          ? "Controlled documents have owner, version and review date"
          : snap.documentCount > 0
            ? "Approve documents and set owner plus next review date (ISO 7.5)"
            : "Add the first controlled document",
      };
    case "operationalControl":
      return {
        level: levelFor(
          snap.inspectionCount > 0 || snap.hasRams || snap.hasCoshh,
          false,
        ),
        detail:
          snap.inspectionCount > 0 || snap.hasRams || snap.hasCoshh
            ? "Operational controls are in use"
            : "Record inspections, RAMS or COSHH for the work you do",
      };
    case "hierarchy":
      return {
        level: levelFor(snap.riskWithControlsCount > 0, snap.riskAssessmentCount > 0),
        detail:
          snap.riskWithControlsCount > 0
            ? `${snap.riskWithControlsCount} risks with hierarchy controls`
            : "Add controls on significant risks (eliminate → PPE)",
      };
    case "moc":
      return {
        level: levelFor(snap.changeCount > 0, false),
        detail: snap.changeCount > 0 ? `${snap.changeCount} managed changes` : "Record the first planned change",
      };
    case "procurement":
      return {
        level: levelFor(snap.contractorCount > 0, false),
        detail:
          snap.contractorCount > 0
            ? `${snap.contractorCount} contractor records`
            : "Add contractors you use, or document why none apply",
      };
    case "emergency":
      return {
        level: levelFor(snap.fireAssessment && snap.fireDrillInYear, snap.fireAssessment || snap.fireDrillInYear),
        detail:
          snap.fireAssessment && snap.fireDrillInYear
            ? "Fire risk assessment and a drill this year"
            : "Complete the fire risk assessment and record a drill",
      };
    case "monitoring":
      return {
        level: levelFor(snap.inspectionCount > 0 || snap.objectiveCount > 0, false),
        detail:
          snap.inspectionCount > 0 || snap.objectiveCount > 0
            ? "Monitoring is running"
            : "Use inspections or objectives to monitor performance",
      };
    case "customer":
      return {
        level: levelFor(snap.interestedPartyCount > 0, false),
        detail: "Customer and interested-party needs are on the register",
      };
    case "customerSatisfaction":
      return {
        level: levelFor(snap.customerFeedbackCount > 0, snap.interestedPartyCount > 0),
        detail:
          snap.customerFeedbackCount > 0
            ? `${snap.customerFeedbackCount} customer feedback records`
            : "Record the first customer perception (ISO 9001 9.1.2)",
      };
    case "processes":
      return {
        level: levelFor(snap.processCount >= 2, snap.processCount > 0),
        detail:
          snap.processCount >= 2
            ? `${snap.processCount} QMS processes named`
            : snap.processCount === 1
              ? "Add at least one more process so interactions are visible"
              : "Name the processes that deliver the work (ISO 9001 4.4)",
      };
    case "design":
      return {
        level: levelFor(snap.excludeDesignJustified || snap.approvedClauseKeys.includes("9001-8.3"), false),
        detail: snap.excludeDesignJustified
          ? "Clause 8.3 excluded with written justification (ISO 9001 4.3)"
          : snap.approvedClauseKeys.includes("9001-8.3")
            ? "Design records are controlled against 8.3"
            : "Exclude 8.3 in the approved scope with justification, or attach design records",
      };
    case "internalAudit": {
      const standardsCovered =
        snap.auditCovers45001 && snap.auditCovers9001 && (!snap.environmentModuleOn || snap.auditCovers14001);
      return {
        level: levelFor(standardsCovered, snap.auditWithIsoClauses || snap.completedAuditCount > 0),
        detail: standardsCovered
          ? "Internal audits cover the standards that are switched on"
          : snap.completedAuditCount === 0
            ? "No completed internal audit"
            : snap.environmentModuleOn && !snap.auditCovers14001
              ? "Sample ISO 14001 clauses as well as ISO 45001 and ISO 9001"
              : "Complete internal audit findings against ISO 45001 and ISO 9001 clauses",
      };
    }
    case "hazardIdentification":
      return {
        level: levelFor(snap.riskCompleteCount > 0, snap.riskAssessmentCount > 0),
        detail:
          snap.riskCompleteCount > 0
            ? "Hazards name who might be harmed"
            : "Identify the hazard and who might be harmed",
      };
    case "planningAction":
      return {
        level: levelFor(snap.actionsWithEffectiveness > 0, snap.openActionCount > 0 || snap.riskWithControlsCount > 0),
        detail:
          snap.actionsWithEffectiveness > 0
            ? "Planned actions have an effectiveness review"
            : "Raise an action and record whether it worked",
      };
    case "resources":
      return {
        level: levelFor(snap.orgNodeCount >= 2 && snap.trainingRecordCount > 0 && snap.expiredTrainingCount === 0, snap.orgNodeCount > 0),
        detail:
          snap.orgNodeCount >= 2 && snap.expiredTrainingCount === 0 && snap.trainingRecordCount > 0
            ? "Roles and current competence are recorded"
            : "Name the roles and keep training in date",
      };
    case "monitoringEquipment":
      return {
        level: levelFor(snap.assetCount > 0 && snap.assetInspectionCount > 0, snap.assetCount > 0),
        detail:
          snap.assetInspectionCount > 0
            ? "Equipment and inspections are on the register"
            : "Register the equipment and record an inspection",
      };
    case "productionControl":
      return {
        level: levelFor(snap.inspectionCount > 0 || snap.hasRams, false),
        detail:
          snap.inspectionCount > 0 || snap.hasRams
            ? "Work is controlled by inspections or RAMS"
            : "Record an inspection or a RAMS for the work",
      };
    case "analysis":
      return {
        level: levelFor(
          (snap.inspectionCount > 0 || snap.objectiveCount > 0) && snap.customerFeedbackCount > 0,
          snap.inspectionCount > 0 || snap.objectiveCount > 0,
        ),
        detail:
          snap.customerFeedbackCount > 0
            ? "Performance data and customer feedback are both recorded"
            : "Add customer feedback alongside the monitoring you already do",
      };
    case "environmentalAspects":
      return {
        level: levelFor(snap.environmentalAspectCompleteCount > 0, snap.environmentalAspectCount > 0),
        detail:
          snap.environmentalAspectCompleteCount > 0
            ? `${snap.environmentalAspectCompleteCount} significant aspects with a control and an owner`
            : snap.environmentalAspectCount > 0
              ? "Add a control and an owner on each significant aspect"
              : "Record the first environmental aspect",
      };
    case "lifecycle":
      return {
        level: levelFor(snap.lifecycleRecordedCount > 0 && snap.environmentalAspectCompleteCount > 0, snap.environmentalAspectCount > 0),
        detail:
          snap.lifecycleRecordedCount > 0
            ? "Life-cycle stage is recorded on an aspect"
            : "Record upstream, own operation or downstream on the aspect",
      };
    case "environmentalEmergency":
      return {
        level: levelFor(
          (snap.fireAssessment || snap.fireDrillInYear) && snap.environmentalAspectCount > 0,
          snap.fireAssessment || snap.fireDrillInYear || snap.environmentalAspectCount > 0,
        ),
        detail:
          (snap.fireAssessment || snap.fireDrillInYear) && snap.environmentalAspectCount > 0
            ? "Emergency arrangements sit alongside the environmental aspects"
            : "Record an emergency drill or fire risk assessment and an environmental aspect",
      };
    case "managementReview":
      return {
        level: levelFor(snap.completedReviewCount > 0, false),
        detail:
          snap.completedReviewCount > 0
            ? `${snap.completedReviewCount} completed management reviews`
            : "Complete the first management review",
      };
    case "incidents":
      return {
        level: levelFor(snap.incidentCount > 0, false),
        detail:
          snap.incidentCount > 0
            ? `${snap.incidentCount} accident-book entries`
            : "Open the accident book — even a nil return shows the process",
      };
    case "correctiveAction":
      return {
        level: levelFor(snap.actionsWithEffectiveness > 0, snap.openActionCount > 0),
        detail:
          snap.actionsWithEffectiveness > 0
            ? `${snap.actionsWithEffectiveness} actions with effectiveness recorded`
            : "Close actions with an effectiveness review",
      };
    case "continualImprovement":
      return {
        level: levelFor(
          snap.actionsWithEffectiveness > 0 && snap.completedReviewCount > 0,
          snap.openActionCount > 0 || snap.completedAuditCount > 0,
        ),
        detail:
          snap.actionsWithEffectiveness > 0
            ? "Improvement actions are being verified"
            : "Raise and verify improvement actions from audits and incidents",
      };
    default:
      return { level: "missing", detail: "Not evaluated" };
  }
}

export function evaluateIsoClauses(snap: IsoEvidenceSnapshot): IsoClauseStatus[] {
  return ALL_ISO_CLAUSES.map((clause) => {
    const result = evaluateEvidenceKey(clause.evidenceKey, snap);
    return { clause, ...result };
  });
}

export function buildIsoJourney(statuses: IsoClauseStatus[]): IsoJourney {
  let currentAssigned = false;
  const phases: IsoPhaseProgress[] = ISO_PHASES.map((phase) => {
    const clauses = statuses.filter((item) => item.clause.phase === phase.id);
    const completeCount = clauses.filter((item) => item.level === "covered").length;
    const complete = clauses.length > 0 && completeCount === clauses.length;
    let status: IsoPhaseProgress["status"];
    if (complete) {
      status = "complete";
    } else if (!currentAssigned) {
      status = "current";
      currentAssigned = true;
    } else {
      status = "upcoming";
    }
    return {
      id: phase.id,
      title: phase.title,
      gain: phase.gain,
      completeCount,
      totalCount: clauses.length,
      status,
      next: clauses.find((item) => item.level !== "covered") ?? null,
      clauses,
    };
  });

  const coveredCount = statuses.filter((item) => item.level === "covered").length;
  const foundationMissing = phases[0]?.clauses.some((item) => item.level === "missing") ?? false;
  const current = phases.find((phase) => phase.status === "current");
  const nextStep =
    statuses.find((item) => item.level === "missing") ??
    current?.next ??
    statuses.find((item) => item.level !== "covered") ??
    null;

  return {
    mode: foundationMissing ? "wizard" : "steady",
    phases,
    nextStep,
    coveredCount,
    totalCount: statuses.length,
    percent: statuses.length === 0 ? 0 : Math.round((coveredCount / statuses.length) * 100),
  };
}

export const EMPTY_ISO_SNAPSHOT: IsoEvidenceSnapshot = {
  contextCount: 0,
  contextWithRelevanceCount: 0,
  riskCompleteCount: 0,
  environmentalAspectCount: 0,
  environmentalAspectCompleteCount: 0,
  lifecycleRecordedCount: 0,
  assetCount: 0,
  assetInspectionCount: 0,
  environmentModuleOn: false,
  interestedPartyCount: 0,
  hasScope: false,
  scopeApproved: false,
  hasQualityScope: false,
  policyPublished: false,
  policyAcknowledged: false,
  hasQualityPolicy: false,
  orgNodeCount: 0,
  consultationCount: 0,
  riskAssessmentCount: 0,
  riskWithControlsCount: 0,
  opportunityCount: 0,
  legalRequirementCount: 0,
  evaluatedLegalCount: 0,
  objectiveCount: 0,
  expiredTrainingCount: 0,
  trainingRecordCount: 0,
  documentCount: 0,
  inspectionCount: 0,
  hasRams: false,
  hasCoshh: false,
  changeCount: 0,
  contractorCount: 0,
  fireDrillInYear: false,
  fireAssessment: false,
  completedAuditCount: 0,
  auditWithIsoClauses: false,
  auditCovers45001: false,
  auditCovers9001: false,
  auditCovers14001: false,
  incidentCount: 0,
  nearMissCount: 0,
  whistleblowingCount: 0,
  actionsWithEffectiveness: 0,
  openActionCount: 0,
  completedReviewCount: 0,
  processCount: 0,
  customerFeedbackCount: 0,
  approvedClauseKeys: [],
  documentControlAdequate: false,
  excludeDesign: false,
  excludeDesignJustified: false,
};
