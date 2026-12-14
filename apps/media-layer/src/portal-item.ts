import Portal from "@arcgis/core/portal/Portal.js";
import PortalItem from "@arcgis/core/portal/PortalItem.js";

export function createPortal(portalUrl: string): Portal {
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
  return new Portal({ url: url.href.replace(/\/+$/, "") });
}

export function createPortalItem(portalUrl: string, itemId: string): PortalItem {
  const id = itemId.trim();
  if (!/^[a-f0-9]{32}$/i.test(id)) {
    throw new Error("Enter a 32-character portal item ID.");
  }
  return new PortalItem({ id, portal: createPortal(portalUrl) });
}
