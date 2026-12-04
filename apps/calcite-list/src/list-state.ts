export interface ListItemData {
  label: string;
  description: string;
  value: string;
  originalPath: string;
  favorite: boolean;
  selected: boolean;
  children: ListItemData[];
}

export function getStateSummary(items: ListItemData[]) {
  const rows: { item: ListItemData; path: string; positionChanged: boolean }[] = [];
  let favorites = 0;
  let selected = 0;
  let moved = 0;

  function visit(items: ListItemData[], parentPath = ""): void {
    items.forEach((item, index) => {
      const path = parentPath ? `${parentPath}.${index + 1}` : `${index + 1}`;
      const positionChanged = item.originalPath !== path;
      favorites += Number(item.favorite);
      selected += Number(item.selected);
      moved += Number(positionChanged);
      if (positionChanged || item.favorite || item.selected) {
        rows.push({ item, path, positionChanged });
      }
      visit(item.children, path);
    });
  }

  visit(items);
  return { rows, favorites, selected, moved };
}

export function syncItemOrder(items: ListItemData[], values: string[]): void {
  const itemsByValue = new Map(items.map((item) => [item.value, item]));
  if (values.length !== items.length || new Set(values).size !== values.length) {
    throw new Error("Reordered list must contain each existing item exactly once");
  }
  const reordered = values.map((value) => {
    const item = itemsByValue.get(value);
    if (!item) {
      throw new Error(`Unknown list item: ${value}`);
    }
    return item;
  });
  items.splice(0, items.length, ...reordered);
}

export function syncSelection(
  itemsByValue: Map<string, ListItemData>,
  elements: Iterable<{ value: string; selected: boolean }>,
): void {
  for (const element of elements) {
    const item = itemsByValue.get(element.value);
    if (!item) {
      throw new Error(`Unknown list item: ${element.value}`);
    }
    item.selected = element.selected;
  }
}
