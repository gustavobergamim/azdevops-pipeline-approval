import * as SDK from "azure-devops-extension-sdk";
import { ReleaseRestClient, ApprovalStatus, EnvironmentStatus, ReleaseApproval } from "azure-devops-extension-api/Release";
import { getClient, IProjectPageService, CommonServiceIds, IProjectInfo } from "azure-devops-extension-api";
import { ClassicApproval, ClassicApprovalActionResult } from "@src-root/hub/model/ClassicApproval";
import { mapWithConcurrency, errorMessage } from "@src-root/hub/services/async";

const REQUEST_CONCURRENCY = 4;

export class ReleaseApprovalService {

    async findAllApprovals(): Promise<ReleaseApproval[]> {
        const projectService = await SDK.getService<IProjectPageService>(CommonServiceIds.ProjectPageService);
        const project = await projectService.getProject();
        const currentUser = SDK.getUser();
        if (!project) return [];
        let client: ReleaseRestClient = getClient(ReleaseRestClient);
        const allApprovals: ReleaseApproval[] = [];
        const top = 500;
        let approvals: ReleaseApproval[];
        let continuationToken = 0;
        do {
            approvals = await client.getApprovals(project.name, currentUser.id, undefined, undefined, undefined, top, continuationToken, undefined, true);
            if (approvals.length > 0) {
                allApprovals.push(...approvals.filter(a => a.id != continuationToken));
                continuationToken = approvals[approvals.length - 1].id;
            }
        } while (approvals.length == top);
        return allApprovals;
    }

    async findApprovals(top: number = 50, continuationToken: number = 0): Promise<ReleaseApproval[]> {
        const projectService = await SDK.getService<IProjectPageService>(CommonServiceIds.ProjectPageService);
        const project = await projectService.getProject();
        const currentUser = SDK.getUser();
        if (!project) return [];
        let client: ReleaseRestClient = getClient(ReleaseRestClient);
        let approvals = await client.getApprovals(project.name, currentUser.id, undefined, undefined, undefined, top, continuationToken, undefined, true);
        return approvals;
    }

    private async scheduleDeployment(approval: ReleaseApproval, deferredDate: Date): Promise<void> {
        const projectService = await SDK.getService<IProjectPageService>(CommonServiceIds.ProjectPageService);
        const project = await projectService.getProject();
        if (!project) throw new Error("Project not found.");
        let client: ReleaseRestClient = getClient(ReleaseRestClient);
        const updateMetadata = {
            scheduledDeploymentTime: deferredDate,
            comment: '',
            status: EnvironmentStatus.Undefined,
            variables: {}
        };
        await client.updateReleaseEnvironment(updateMetadata, project.name, approval.release.id, approval.releaseEnvironment.id);
    }

    private async changeStatus(approval: ReleaseApproval, approvalStatus: ApprovalStatus, comment: string): Promise<void> {
        const projectService = await SDK.getService<IProjectPageService>(CommonServiceIds.ProjectPageService);
        const project = await projectService.getProject();
        if (!project) throw new Error("Project not found.");

        let client: ReleaseRestClient = getClient(ReleaseRestClient);
        approval.status = approvalStatus;
        approval.comments = comment;
        await client.updateReleaseApproval(approval, project.name, approval.id);
    }

    /** Approves each approval on its own (4 at a time), so one failure doesn't stop the others. */
    async approveAll(approvals: ClassicApproval[], comment: string, deferredDate?: Date | null): Promise<ClassicApprovalActionResult[]> {
        return this.runAll(approvals, approval => this.approve(approval, comment, deferredDate));
    }

    async approve(approval: ReleaseApproval, comment: string, deferredDate?: Date | null): Promise<void> {
        if (deferredDate) {
            await this.scheduleDeployment(approval, deferredDate);
        }
        await this.changeStatus(approval, ApprovalStatus.Approved, comment);
    }

    /** Rejects each approval on its own (4 at a time), so one failure doesn't stop the others. */
    async rejectAll(approvals: ClassicApproval[], comment: string): Promise<ClassicApprovalActionResult[]> {
        return this.runAll(approvals, approval => this.reject(approval, comment));
    }

    private async runAll(approvals: ClassicApproval[], action: (approval: ClassicApproval) => Promise<void>): Promise<ClassicApprovalActionResult[]> {
        return mapWithConcurrency(approvals, REQUEST_CONCURRENCY, async (approval): Promise<ClassicApprovalActionResult> => {
            try {
                await action(approval);
                return { approval };
            } catch (error) {
                return { approval, error: errorMessage(error) };
            }
        });
    }

    async reject(approval: ReleaseApproval, comment: string): Promise<void> {
        await this.changeStatus(approval, ApprovalStatus.Rejected, comment);
    }
}