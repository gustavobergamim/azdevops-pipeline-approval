import * as SDK from "azure-devops-extension-sdk";
import { CommonServiceIds, ILocationService } from "azure-devops-extension-api";

/** The collection (organization) URL, ending with "/", e.g. https://dev.azure.com/org/. */
export async function getCollectionUrl(): Promise<string> {
    const locationService = await SDK.getService<ILocationService>(CommonServiceIds.LocationService);
    const url = await locationService.getServiceLocation();
    return url.endsWith("/") ? url : url + "/";
}
