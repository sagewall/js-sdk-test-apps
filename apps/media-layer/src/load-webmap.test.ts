import PortalItem from "@arcgis/core/portal/PortalItem.js";
import WebMap from "@arcgis/core/WebMap.js";
import { afterAll, afterEach, expect, test, vi } from "vite-plus/test";
import { loadWebMap } from "./load-webmap";
import { createPortal } from "./portal-item";

vi.hoisted(() => vi.stubGlobal("self", globalThis));
afterEach(() => vi.restoreAllMocks());
afterAll(() => vi.unstubAllGlobals());

const itemId = "0123456789abcdef0123456789abcdef";

function mockItemLoad(type = "Web Map") {
  return vi.spyOn(PortalItem.prototype, "load").mockImplementation(async function (
    this: PortalItem,
  ) {
    this.type = type;
    return this;
  });
}

test("creates an explicit save portal without falling back to ArcGIS Online", () => {
  expect(createPortal(" https://example.com/portal/ ").url).toBe("https://example.com/portal");
});

test.each(["", "not-a-url", "file:///portal", "https://example.com/portal?item=123"])(
  "rejects an invalid save portal URL: %s",
  (url) => {
    expect(() => createPortal(url)).toThrow();
  },
);

test("loads a WebMap from the specified Enterprise portal and keeps its save identity", async () => {
  mockItemLoad();
  const loadAll = vi.spyOn(WebMap.prototype, "loadAll").mockImplementation(async function (
    this: WebMap,
  ) {
    return this;
  });
  const map = await loadWebMap(" https://example.com/portal/ ", ` ${itemId} `);
  expect(map.portalItem?.id).toBe(itemId);
  expect(map.portalItem?.portal.url).toBe("https://example.com/portal");
  expect(loadAll).toHaveBeenCalledOnce();
  expect(map.destroyed).toBe(false);
  map.destroy();
});

test.each([
  ["https://www.arcgis.com", "not-an-item-id"],
  ["not-a-url", itemId],
  ["file:///portal", itemId],
  ["https://example.com/portal?item=123", itemId],
])("rejects invalid load inputs before contacting the portal: %s %s", async (portal, id) => {
  const load = mockItemLoad();
  await expect(loadWebMap(portal, id)).rejects.toThrow();
  expect(load).not.toHaveBeenCalled();
});

test("rejects non-WebMap items and releases the candidate map", async () => {
  mockItemLoad("Feature Service");
  const loadAll = vi.spyOn(WebMap.prototype, "loadAll");
  const destroy = vi.spyOn(WebMap.prototype, "destroy");
  await expect(loadWebMap("https://www.arcgis.com", itemId)).rejects.toThrow("not a WebMap");
  expect(loadAll).not.toHaveBeenCalled();
  expect(destroy).toHaveBeenCalledOnce();
});

test("surfaces loading failures and releases the candidate map", async () => {
  mockItemLoad();
  vi.spyOn(WebMap.prototype, "loadAll").mockRejectedValue(new Error("Layer failed to load"));
  const destroy = vi.spyOn(WebMap.prototype, "destroy");
  await expect(loadWebMap("https://www.arcgis.com", itemId)).rejects.toThrow(
    "Layer failed to load",
  );
  expect(destroy).toHaveBeenCalledOnce();
});
