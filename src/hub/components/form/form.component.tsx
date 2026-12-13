import * as React from "react";
import { Panel } from "azure-devops-ui/Panel";
import { ObservableValue } from "azure-devops-ui/Core/Observable";
import { ArrayItemProvider } from "azure-devops-ui/Utilities/Provider";
import { ReleaseApprovalAction, ActionType } from "@src-root/hub/model/ReleaseApprovalAction";
import { Observer } from "azure-devops-ui/Observer";
import { Card } from "azure-devops-ui/Card";
import { FormReleaseList } from "@src-root/hub/components/form/releaselist.component";
import { ConditionalChildren } from "azure-devops-ui/ConditionalChildren";
import { FormDeferredDeployment } from "@src-root/hub/components/form/deferreddeployment.component";
import { ReleaseApprovalService } from "@src-root/hub/services/release-approval.service";
import { ReleaseApprovalEvents, EventType } from "@src-root/hub/model/ReleaseApprovalEvents";
import { ReleaseApproval } from "azure-devops-extension-api/Release";
import { FormItem } from "azure-devops-ui/FormItem";
import { TextField, TextFieldWidth } from "azure-devops-ui/TextField";
import { MessageCard, MessageCardSeverity } from "azure-devops-ui/MessageCard";
import { ClassicApproval, ClassicApprovalActionResult } from "@src-root/hub/model/ClassicApproval";

export interface IReleaseApprovalFormProps {
    action: ObservableValue<ReleaseApprovalAction>;
}

export default class ReleaseApprovalForm extends React.Component<IReleaseApprovalFormProps> {

    private _releaseService: ReleaseApprovalService = new ReleaseApprovalService();
    private _isOpen: ObservableValue<boolean> = new ObservableValue<boolean>(false);
    private _busy: ObservableValue<boolean> = new ObservableValue<boolean>(false);
    private _releases?: ArrayItemProvider<ReleaseApproval>;
    private _approvalComment = new ObservableValue<string | undefined>("");
    private _deferredDeployment: React.RefObject<FormDeferredDeployment>;
    private get deferredDeployment() {
        return this._deferredDeployment.current as FormDeferredDeployment;
    }

    constructor(props: IReleaseApprovalFormProps) {
        super(props);
        this._deferredDeployment = React.createRef();
    }

    render(): JSX.Element {
        return (
            <Observer isDialogOpen={this._isOpen} busy={this._busy}>
                {(props: { isDialogOpen: boolean, busy: boolean }) => {
                    const skippedCount = this.getSkipped().length;
                    return props.isDialogOpen ? (
                        <Panel
                            lightDismiss={false}
                            titleProps={{ text: `Release ${this.props.action.value.title} confirmation` }}
                            description={`Confirm that you want to ${this.props.action.value.action} the following releases:`}
                            footerButtonProps={[
                                {
                                    text: "Cancel",
                                    onClick: this.closeDialog,
                                    disabled: props.busy
                                },
                                {
                                    text: props.busy ? "Working..." : "Confirm",
                                    onClick: this.confirmAction,
                                    primary: true,
                                    disabled: props.busy
                                }
                            ]}
                            onDismiss={this.closeDialog}>
                            <div>
                                {skippedCount > 0
                                    ? <MessageCard className="flex-self-stretch" severity={MessageCardSeverity.Warning}>
                                        {`${skippedCount} of the selected approval(s) ask approvers to sign in again, which only Azure DevOps can do. They will be skipped: use "Open stage" on their rows to ${this.props.action.value.action} them on the release page.`}
                                    </MessageCard>
                                    : null}
                                <Card>
                                    <div className="ms-Grid" dir="ltr">
                                        <div className="ms-Grid-row" style={{ display: "flex", maxHeight: "200px" }}>
                                            <FormReleaseList releases={this._releases} />
                                        </div>
                                        <div className="ms-Grid-row">
                                            <FormItem label="Comment:">
                                                <TextField
                                                    value={this._approvalComment}
                                                    onChange={(e, newValue) => (this._approvalComment.value = newValue)}
                                                    multiline
                                                    rows={4}
                                                    width={TextFieldWidth.auto} />
                                            </FormItem>
                                        </div>
                                    </div>
                                </Card>
                                <ConditionalChildren renderChildren={this.props.action.value.allowDefer}>
                                    <FormDeferredDeployment ref={this._deferredDeployment} />
                                </ConditionalChildren>
                            </div>
                        </Panel>) : null;
                }}
            </Observer>
        );
    }

    openDialog(releases: ArrayItemProvider<ReleaseApproval>): void {
        this._approvalComment.value = "";
        this._releases = releases;
        this._isOpen.value = true;
    }

    closeDialog = () => {
        if (this._busy.value) return;
        this._isOpen.value = false;
    }

    private getSkipped(): ClassicApproval[] {
        return this._releases ? (this._releases.value as ClassicApproval[]).filter(a => a.requiresIdentityRevalidation) : [];
    }

    private confirmAction = async () => {
        if (!this._releases || this._busy.value) return;
        let deferredDate: Date | null = null;
        if (this.deferredDeployment
            && this.deferredDeployment.deferredDeploymentEnabled
            && this.props.action.value.allowDefer) {
            if (!this.deferredDeployment.validateDeferredDeploymentDate()) return;
            deferredDate = this.deferredDeployment.selectedDate;
        }
        const action = this.props.action.value;
        const approvals = (this._releases.value as ClassicApproval[]).filter(a => !a.requiresIdentityRevalidation);
        const comment = this._approvalComment.value || "";
        let results: ClassicApprovalActionResult[] = [];
        this._busy.value = true;
        try {
            results = action.type == ActionType.Approve
                ? await this._releaseService.approveAll(approvals, comment, deferredDate)
                : await this._releaseService.rejectAll(approvals, comment);
        } finally {
            this._busy.value = false;
        }
        this.closeDialog();
        ReleaseApprovalEvents.fire(EventType.ClearGridSelection);
        ReleaseApprovalEvents.fire(EventType.ClassicActionCompleted, action, results, this.getSkipped());
        setTimeout(() => ReleaseApprovalEvents.fire(EventType.RefreshGrid), 1000);
    }
}