import FeatureLayer from "@arcgis/core/layers/FeatureLayer.js";
import GroupLayer from "@arcgis/core/layers/GroupLayer.js";
import Layer from "@arcgis/core/layers/Layer.js";
import { afterAll, afterEach, expect, test, vi } from "vite-plus/test";
import { loadPortalLayer } from "./load-portal-layer";

vi.hoisted(() => vi.stubGlobal("self", globalThis));
afterEach(() => vi.restoreAllMocks());
afterAll(() => vi.unstubAllGlobals());

const itemId = "0123456789abcdef0123456789abcdef";

test("loads a layer using the specified portal and item identity", async () => {
  const layer = new FeatureLayer();
  const fromPortalItem = vi.spyOn(Layer, "fromPortalItem").mockResolvedValue(layer);
  const load = vi.spyOn(layer, "load").mockResolvedValue(layer);

  expect(await loadPortalLayer(" https://example.com/portal/ ", ` ${itemId} `)).toBe(layer);
  const item = fromPortalItem.mock.calls[0]?.[0].portalItem;
  expect(item?.id).toBe(itemId);
  expect(item?.portal?.url).toBe("https://example.com/portal");
  expect(load).toHaveBeenCalledOnce();
  expect(layer.destroyed).toBe(false);
  layer.destroy();
});

test("loads all children of a group item", async () => {
  const group = new GroupLayer();
  vi.spyOn(Layer, "fromPortalItem").mockResolvedValue(group);
  const loadAll = vi.spyOn(group, "loadAll").mockResolvedValue(group);

  expect(await loadPortalLayer("https://www.arcgis.com", itemId)).toBe(group);
  expect(loadAll).toHaveBeenCalledOnce();
  group.destroy();
});

test("rejects invalid input before requesting a layer", async () => {
  const fromPortalItem = vi.spyOn(Layer, "fromPortalItem");
  await expect(loadPortalLayer("https://www.arcgis.com", "invalid")).rejects.toThrow("item ID");
  expect(fromPortalItem).not.toHaveBeenCalled();
});

test("surfaces unsupported or inaccessible item errors", async () => {
  vi.spyOn(Layer, "fromPortalItem").mockRejectedValue(new Error("Unsupported item"));
  await expect(loadPortalLayer("https://www.arcgis.com", itemId)).rejects.toThrow(
    "Unsupported item",
  );
});

test("releases a layer when loading fails", async () => {
  const layer = new FeatureLayer();
  vi.spyOn(Layer, "fromPortalItem").mockResolvedValue(layer);
  vi.spyOn(layer, "load").mockRejectedValue(new Error("Layer load failed"));

  await expect(loadPortalLayer("https://www.arcgis.com", itemId)).rejects.toThrow(
    "Layer load failed",
  );
  expect(layer.destroyed).toBe(true);
});

test("rejects standalone tables and releases them", async () => {
  const layer = new FeatureLayer();
  vi.spyOn(Layer, "fromPortalItem").mockResolvedValue(layer);
  vi.spyOn(layer, "load").mockResolvedValue(layer);
  vi.spyOn(layer, "isTable", "get").mockReturnValue(true);

  await expect(loadPortalLayer("https://www.arcgis.com", itemId)).rejects.toThrow("table");
  expect(layer.destroyed).toBe(true);
});
