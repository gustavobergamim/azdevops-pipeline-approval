import * as SDK from "azure-devops-extension-sdk";
import { ReleaseApproval } from "azure-devops-extension-api/Release";
import { IProjectPageService, CommonServiceIds } from "azure-devops-extension-api";
import { getCollectionUrl } from "@src-root/hub/services/location.service";

export class ReleaseService {

    /**
     * Adds web links to the release definition, release and stage, which the approvals API doesn't
     * return. They are built from the ids, so they work for pre- and post-deployment approvals alike.
     */
    async fillLinks(approvals: ReleaseApproval[]): Promise<void> {
        if (approvals.length === 0) return;
        const projectService = await SDK.getService<IProjectPageService>(CommonServiceIds.ProjectPageService);
        const project = await projectService.getProject();
        if (!project) return;

        const baseUrl = (await getCollectionUrl()) + encodeURIComponent(project.id) + "/_release";
        approvals.forEach(approval => this.setLinks(approval, baseUrl));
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
}
