import WebMap from "@arcgis/core/WebMap.js";
import { createPortalItem } from "./portal-item";

export async function loadWebMap(portalUrl: string, itemId: string): Promise<WebMap> {
  const item = createPortalItem(portalUrl, itemId);
  const webMap = new WebMap({ portalItem: item });
  try {
    await item.load();
    if (item.type !== "Web Map") throw new Error("The portal item is not a WebMap.");
    await webMap.loadAll();
    return webMap;
  } catch (error) {
    webMap.destroy();
    throw error;
  }
}
