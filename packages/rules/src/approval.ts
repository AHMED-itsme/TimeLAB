export type ApprovalRuleKind = "ALL" | "MAJORITY" | "N";
export type VoteDecision = "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";

export interface PolicyEvaluationInput {
  rule: ApprovalRuleKind;
  requiredCount?: number;
  totalEligibleApprovers: number;
  decisions: VoteDecision[];
}

export interface PolicyEvaluationResult {
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED" | "CHANGES_REQUESTED";
  requiredApprovals: number;
  approvedCount: number;
  rejectedCount: number;
  changesRequestedCount: number;
}

export function computeRequiredApprovals(
  rule: ApprovalRuleKind,
  totalEligibleApprovers: number,
  configuredN = 1
): number {
  const safeTotal = Math.max(1, totalEligibleApprovers);
  if (rule === "ALL") return safeTotal;
  if (rule === "MAJORITY") return Math.floor(safeTotal / 2) + 1;
  return Math.min(safeTotal, Math.max(1, configuredN));
}

export function evaluateApprovalPolicy(input: PolicyEvaluationInput): PolicyEvaluationResult {
  const requiredApprovals = computeRequiredApprovals(
    input.rule,
    input.totalEligibleApprovers,
    input.requiredCount ?? 1
  );

  const approvedCount = input.decisions.filter((d) => d === "APPROVED").length;
  const rejectedCount = input.decisions.filter((d) => d === "REJECTED").length;
  const changesRequestedCount = input.decisions.filter((d) => d === "CHANGES_REQUESTED").length;

  if (changesRequestedCount > 0) {
    return {
      status: "CHANGES_REQUESTED",
      requiredApprovals,
      approvedCount,
      rejectedCount,
      changesRequestedCount
    };
  }

  const remainingVotes = Math.max(0, input.totalEligibleApprovers - input.decisions.length);
  // If rule is ALL and anyone rejected, or if even all remaining votes cannot reach requiredApprovals -> REJECTED
  if ((input.rule === "ALL" && rejectedCount > 0) || approvedCount + remainingVotes < requiredApprovals) {
    return {
      status: "REJECTED",
      requiredApprovals,
      approvedCount,
      rejectedCount,
      changesRequestedCount
    };
  }

  if (approvedCount >= requiredApprovals) {
    return {
      status: "APPROVED",
      requiredApprovals,
      approvedCount,
      rejectedCount,
      changesRequestedCount
    };
  }

  return {
    status: "PENDING_APPROVAL",
    requiredApprovals,
    approvedCount,
    rejectedCount,
    changesRequestedCount
  };
}
