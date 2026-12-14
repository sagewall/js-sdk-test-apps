import GroupLayer from "@arcgis/core/layers/GroupLayer.js";
import Layer from "@arcgis/core/layers/Layer.js";
import { createPortalItem } from "./portal-item";

export async function loadPortalLayer(portalUrl: string, itemId: string): Promise<Layer> {
  const layer = await Layer.fromPortalItem({
    portalItem: createPortalItem(portalUrl, itemId),
  });
  try {
    if (layer instanceof GroupLayer) {
      await layer.loadAll();
    } else {
      await layer.load();
    }
    if ("isTable" in layer && layer.isTable === true) {
      throw new Error("This item is a table. Choose a spatial layer item.");
    }
    return layer;
  } catch (error) {
    layer.destroy();
    throw error;
  }
}
