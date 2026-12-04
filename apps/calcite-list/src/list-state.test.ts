import { describe, expect, it } from "vite-plus/test";
import type { ListItemData } from "./list-state";
import { getStateSummary, syncItemOrder, syncSelection } from "./list-state";

function item(path: string, children: ListItemData[] = []): ListItemData {
  return {
    label: `Item ${path}`,
    description: "",
    value: path,
    originalPath: path,
    favorite: false,
    selected: false,
    children,
  };
}

describe("list state", () => {
  it("uses original paths instead of labels and includes favorites and selections", () => {
    const first = item("1");
    const second = item("2");
    first.label = "Renamed";
    first.favorite = true;
    second.selected = true;
    const summary = getStateSummary([first, second]);
    expect(summary).toMatchObject({ favorites: 1, selected: 1, moved: 0 });
    expect(summary.rows.map(({ item, path }) => [item.label, path])).toEqual([
      ["Renamed", "1"],
      ["Item 2", "2"],
    ]);
  });

  it("tracks reordered items and descendants, and clears moves when order is restored", () => {
    const first = item("1", [item("1.1")]);
    const second = item("2");
    const items = [first, second];
    syncItemOrder(items, ["2", "1"]);
    const summary = getStateSummary(items);
    expect(summary.moved).toBe(3);
    expect(summary.rows.map(({ item, path }) => [item.value, path])).toEqual([
      ["2", "1"],
      ["1", "2"],
      ["1.1", "2.1"],
    ]);
    syncItemOrder(items, ["1", "2"]);
    expect(getStateSummary(items).rows).toEqual([]);
  });

  it("rejects incomplete or invalid reorders without modifying state", () => {
    const items = [item("1"), item("2")];
    expect(() => syncItemOrder(items, ["1"])).toThrow();
    expect(() => syncItemOrder(items, ["1", "1"])).toThrow();
    expect(() => syncItemOrder(items, ["1", "3"])).toThrow("Unknown list item: 3");
    expect(items.map((item) => item.value)).toEqual(["1", "2"]);
  });

  it("synchronizes selection from multiple list items", () => {
    const first = item("1");
    const second = item("2");
    const items = new Map([
      [first.value, first],
      [second.value, second],
    ]);
    syncSelection(items, [
      { value: "1", selected: true },
      { value: "2", selected: true },
    ]);
    expect(getStateSummary([first, second]).selected).toBe(2);
    syncSelection(items, [{ value: "1", selected: false }]);
    expect(getStateSummary([first, second]).rows.map(({ item }) => item.value)).toEqual(["2"]);
  });
});
