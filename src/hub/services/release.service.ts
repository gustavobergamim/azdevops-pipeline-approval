import * as SDK from "azure-devops-extension-sdk";
import { ReleaseRestClient, ReleaseApproval, ApprovalType, Release } from "azure-devops-extension-api/Release";
import { getClient, IProjectPageService, CommonServiceIds } from "azure-devops-extension-api";
import { ClassicApproval } from "@src-root/hub/model/ClassicApproval";
import { mapWithConcurrency } from "@src-root/hub/services/async";
import { getCollectionUrl } from "@src-root/hub/services/location.service";

const REQUEST_CONCURRENCY = 4;

export class ReleaseService {

    /**
     * Adds what the approvals API doesn't return: web links to the release definition, release and
     * stage, built from their ids, and whether the stage's approval policy requires identity
     * revalidation (read from each release, once per release).
     */
    async fillDetails(approvals: ClassicApproval[]): Promise<void> {
        if (approvals.length === 0) return;
        const projectService = await SDK.getService<IProjectPageService>(CommonServiceIds.ProjectPageService);
        const project = await projectService.getProject();
        if (!project) return;

        const baseUrl = (await getCollectionUrl()) + encodeURIComponent(project.id) + "/_release";
        approvals.forEach(approval => this.setLinks(approval, baseUrl));

        const releases = await this.findReleases(project.name, approvals);
        approvals.forEach(approval => {
            const release = releases.get(approval.release.id);
            approval.requiresIdentityRevalidation = !!release && this.requiresIdentityRevalidation(approval, release);
        });
    }

    private setLinks(approval: ReleaseApproval, baseUrl: string): void {
        const releaseId = approval.release.id;
        const environmentId = approval.releaseEnvironment.id;
        approval.releaseDefinition._links = { web: { href: `${baseUrl}?definitionId=${approval.releaseDefinition.id}` } };
        approval.release._links = { web: { href: `${baseUrl}?releaseId=${releaseId}&_a=release-summary` } };
        approval.releaseEnvironment._links = {
            web: { href: `${baseUrl}?releaseId=${releaseId}&_a=release-logs&environmentId=${environmentId}&releaseEnvironmentId=${environmentId}` }
        };
    }

    private async findReleases(project: string, approvals: ReleaseApproval[]): Promise<Map<number, Release>> {
        const releases = new Map<number, Release>();
        const releaseIds = approvals
            .map(approval => approval.release.id)
            .filter((id, index, all) => all.indexOf(id) === index);
        const client: ReleaseRestClient = getClient(ReleaseRestClient);
        await mapWithConcurrency(releaseIds, REQUEST_CONCURRENCY, async releaseId => {
            try {
                releases.set(releaseId, await client.getRelease(project, releaseId));
            } catch {
                // Without the release the policy is unknown: the approval is offered as usual, and
                // a failure when approving is reported then.
            }
        });
        return releases;
    }

    private requiresIdentityRevalidation(approval: ReleaseApproval, release: Release): boolean {
        const environment = (release.environments || []).find(env => env.id === approval.releaseEnvironment.id);
        if (!environment) return false;
        const snapshot = approval.approvalType === ApprovalType.PostDeploy
            ? environment.postApprovalsSnapshot
            : environment.preApprovalsSnapshot;
        return !!(snapshot && snapshot.approvalOptions && snapshot.approvalOptions.enforceIdentityRevalidation);
    }
}
