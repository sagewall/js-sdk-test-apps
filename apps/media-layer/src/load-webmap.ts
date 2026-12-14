import Portal from "@arcgis/core/portal/Portal.js";
import PortalItem from "@arcgis/core/portal/PortalItem.js";
import WebMap from "@arcgis/core/WebMap.js";

export async function loadWebMap(portalUrl: string, itemId: string): Promise<WebMap> {
  const id = itemId.trim();
  if (!/^[a-f0-9]{32}$/i.test(id)) {
    throw new Error("Enter a 32-character WebMap item ID.");
  }
  const url = new URL(portalUrl.trim());
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "Enter an HTTP or HTTPS portal URL without credentials, a query, or a fragment.",
    );
  }
  const portal = new Portal({ url: url.href.replace(/\/+$/, "") });
  const item = new PortalItem({ id, portal });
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
