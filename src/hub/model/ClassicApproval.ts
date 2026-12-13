import { ReleaseApproval } from "azure-devops-extension-api/Release";

/** A classic release approval, with what the grid learns from the release itself. */
export type ClassicApproval = ReleaseApproval & {
    /**
     * The stage's approval policy asks the approver to sign in again before approving. Azure DevOps
     * only offers that on its own release page, so the extension can't complete these approvals.
     */
    requiresIdentityRevalidation?: boolean;
};

export interface ClassicApprovalActionResult {
    approval: ClassicApproval;
    error?: string;
}

/** Web link to the approval's stage in the release, where it can be approved in Azure DevOps. */
export function getStageLink(approval: ReleaseApproval): string {
    const links = approval.releaseEnvironment && approval.releaseEnvironment._links;
    return links && links.web ? links.web.href : "";
}
