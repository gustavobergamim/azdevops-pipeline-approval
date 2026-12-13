# Pipeline Approvals Dashboard

This extension allows you to easily view classic releases and YAML pipeline stages that are pending approval for your user, allowing you to approve them directly from a simple grid view. You can approve them one by one or in batch.

## What's new in 2.1.0

> **Administrator action required:** this version asks for a new permission, **Build (read and execute)**. Azure DevOps doesn't update the extension in your organization until an organization administrator approves it (Organization settings → Extensions). See [Requirements](#requirements).

* New **YAML pipelines** tab: approve or reject the stages of multi-stage YAML pipelines waiting for you (see [YAML pipelines](#yaml-pipelines)).
* The extension is now called **Pipeline Approvals Dashboard** (formerly **Releases Approval Dashboard**), and its hub **Pending Approvals** (formerly **Approve Releases**).
* Classic releases: the release, definition and stage links now open for post-deployment approvals too.
* Classic releases: stages that ask approvers to sign in again (**Revalidate approver identity**) show **Open stage** instead of approve and reject, because only Azure DevOps can ask for the sign-in. Approving or rejecting several releases now waits for every request and lists any failure, with a link to its stage.


## Requirements

Starting with version 2.0.0, this extension uses Azure DevOps REST API version 7.2. It works with Azure DevOps Services and with Azure DevOps Server versions that support REST API 7.2. Older on-premises servers (Azure DevOps Server 2022 and earlier, TFS) are no longer supported. On those servers, use version 1.x of the extension.

Starting with version 2.1.0, the extension also asks for the **Build (read and execute)** scope, used by the **YAML pipelines** tab to approve and reject stages. An organization administrator has to approve the new permission before the update is applied. The same version drops the **Agent pools (read)** scope, which the extension didn't use, and the separate **Build (read)** scope, which **Build (read and execute)** already includes.

## Getting started

![Extension home screen](img/extension-home-screenshot.png)

1. From the Pipeline hub, select the **Pending Approvals** option
2. The hub opens on the **Classic releases** tab, which displays all releases pending approval. If you last used the **YAML pipelines** tab (see [YAML pipelines](#yaml-pipelines)), it opens on that tab instead
3. From each release, you can **approve** or **reject**
   **Note:** If you prefer, you can select more than one release for approval (or rejection) and select **Approve All** (**Reject All**) button.
4. If you want/need, You can schedule deployment for later with deferred deployment feature:

    ![Deferred deployment screen](img/extension-deferreddeployment-screenshot.png)

    > **Important!!!**
    >
    > The date picker field in deferred deployment section has a know issue. The component doesn´t appear with selected Azure DevOps theme. This occurs because this component is from Office UI library and I don´t know how to apply Azure DevOps themes to this library yet. This is a backlog item for next releases.

## YAML pipelines

The **YAML pipelines** tab lists the stages of multi-stage YAML pipeline runs, in the current project, that are waiting for your approval. These are the approvals configured as an **Approvals** check on environments, variable groups and other protected resources, including approvals assigned to a group you belong to.

1. Each row shows the pipeline, the run (with a link to it), the stage, the branch, who the approval is waiting on and for how long. Hover the status to read the approval instructions.
2. Filter the list by pipeline, stage or branch.
3. Approve or reject a single stage from its row, or select several and use **Approve Selected** or **Reject Selected**. The comment you type is saved on the approval. If some of them fail, the tab lists each failure and its reason, and selects again the ones that are still pending so you can retry.
4. When a newer run of the same pipeline and branch is waiting at the same stage, the row shows **Newer run waiting**, and the confirmation panel warns you before you approve the older run.

The tab doesn't list approvals you can't act on (for example, when the person who started the run can't approve it), approvals from the `ManualValidation` task (the API returns them without the run) or approvals from other projects.

## Feature Backlog

This release has minimal functionality to perform approvals, but we are working on more features and enhancements to refine and complete the extension.

Here are some features we're working on. Feel free to suggest any other feature.

* **Grid filters:** allows to filter pending approvals by definition, identifier, status or stage/environment.
* **Sortable columns:** allows to sort items.
* **UI improvements**:
  * add theme support for deferred deployment date picker.
  * add stage grouping (Issue #30)

## Pipeline

[![Build Status](https://dev.azure.com/gustavobergamim/AzureDevOpsExtensions/_apis/build/status/PipelineApproval/PipelineApproval_GitHub_CI?branchName=master)](https://dev.azure.com/gustavobergamim/AzureDevOpsExtensions/_build/latest?definitionId=18&branchName=master)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=pipeline-approval&metric=alert_status&token=8d7f38d749d46a75c3e93782f259193a734bf9af)](https://sonarcloud.io/summary/new_code?id=pipeline-approval)


## Contributors

Special thanks to Vinicius Moura (Microsoft MVP) for always helping with Azure DevOps related questions and ideas.


## Contribute

This extension is free, but if you enjoyed the work and would like to help the developer stay up:

<a href="https://www.buymeacoffee.com/uRKtsLn" target="_blank"><img src="https://bmc-cdn.nyc3.digitaloceanspaces.com/BMC-button-images/custom_images/black_img.png" alt="Buy Me A Coffee" style="height: auto !important;width: auto !important;" ></a>
