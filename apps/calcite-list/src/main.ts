import "@esri/calcite-components/components/calcite-action";
import "@esri/calcite-components/components/calcite-action-menu";
import "@esri/calcite-components/components/calcite-list";
import "@esri/calcite-components/components/calcite-list-item";
import "@esri/calcite-components/main.css";
import "./style.css";

interface ListItemData {
  label: string;
  description: string;
  value: string;
  favorite: boolean;
  selected: boolean;
  children: ListItemData[];
}

const itemCount = 200;
const maxDepth = 4;
export const listState = {
  label: "Randomly nested list",
  items: createItems(),
  lastChange: "No changes yet.",
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app container");
}

const main = document.createElement("main");
const heading = document.createElement("h1");
heading.textContent = "Calcite List";

const summary = document.createElement("p");
summary.textContent = `${itemCount} items randomly grouped across ${maxDepth} levels. Labels and descriptions show original positions and stay fixed when reordered. Reload to generate a new hierarchy.`;

const workspace = document.createElement("div");
workspace.className = "workspace";

const statePanel = document.createElement("aside");
statePanel.className = "state-panel";
statePanel.setAttribute("aria-label", "Live list state");
const stateHeading = document.createElement("h2");
stateHeading.textContent = "Live state";
const stateNote = document.createElement("p");
stateNote.textContent =
  "Only moved, favorite, or selected items are shown. In memory only; reload resets state.";
const stateSummary = document.createElement("p");
const lastChange = document.createElement("p");
lastChange.setAttribute("role", "status");
const tableContainer = document.createElement("div");
tableContainer.className = "state-table-container";
tableContainer.tabIndex = 0;
tableContainer.setAttribute("role", "region");
tableContainer.setAttribute("aria-label", "Item positions, favorites, and selection");
const stateTable = document.createElement("table");
const tableHead = stateTable.createTHead();
const headerRow = tableHead.insertRow();
for (const label of ["Original item", "Current position", "Favorite", "Selected"]) {
  const header = document.createElement("th");
  header.scope = "col";
  header.textContent = label;
  headerRow.append(header);
}
const tableBody = stateTable.createTBody();
const emptyState = document.createElement("p");
emptyState.textContent = "No moved, favorite, or selected items yet.";
tableContainer.append(stateTable);
statePanel.append(stateHeading, stateNote, stateSummary, lastChange, emptyState, tableContainer);

const itemsByValue = new Map<string, ListItemData>();
const itemsByList = new WeakMap<HTMLCalciteListElement, ListItemData[]>();
const list = createList(listState.items, "root", listState.label);
list.filterEnabled = true;
list.addEventListener("calciteListOrderChange", (event) => {
  const { fromEl, toEl } = event.detail;
  if (fromEl !== toEl) {
    throw new Error("Moving items between lists is not supported");
  }
  const items = itemsByList.get(fromEl);
  if (!items) {
    throw new Error("Unknown list in reorder event");
  }
  const reordered = Array.from(
    fromEl.querySelectorAll<HTMLCalciteListItemElement>(":scope > calcite-list-item"),
    (element) => {
      const item = itemsByValue.get(element.value);
      if (!item || !items.includes(item)) {
        throw new Error(`Unknown list item: ${element.value}`);
      }
      return item;
    },
  );
  items.splice(0, items.length, ...reordered);
  listState.lastChange = `Reordered ${fromEl.label}.`;
  renderState();
});
list.addEventListener("calciteListChange", () => {
  for (const element of list.querySelectorAll("calcite-list-item")) {
    const data = itemsByValue.get(element.value);
    if (!data) {
      throw new Error(`Unknown list item: ${element.value}`);
    }
    data.selected = element.selected;
  }
  listState.lastChange = "Selection changed.";
  renderState();
});

workspace.append(list, statePanel);
main.append(heading, summary, workspace);
app.append(main);
renderState();

function renderState(): void {
  const rows = document.createDocumentFragment();
  let favorites = 0;
  let selected = 0;
  let moved = 0;

  function visit(items: ListItemData[], parentPath = ""): void {
    items.forEach((item, index) => {
      const path = parentPath ? `${parentPath}.${index + 1}` : `${index + 1}`;
      const positionChanged = item.label !== `Item ${path}`;
      favorites += Number(item.favorite);
      selected += Number(item.selected);
      moved += Number(positionChanged);
      if (positionChanged || item.favorite || item.selected) {
        const row = document.createElement("tr");
        row.classList.toggle("position-changed", positionChanged);
        for (const value of [
          item.label,
          path,
          item.favorite ? "Yes" : "No",
          item.selected ? "Yes" : "No",
        ]) {
          const cell = row.insertCell();
          cell.textContent = value;
        }
        rows.append(row);
      }
      visit(item.children, path);
    });
  }

  visit(listState.items);
  emptyState.hidden = rows.hasChildNodes();
  tableContainer.hidden = !rows.hasChildNodes();
  tableBody.replaceChildren(rows);
  stateSummary.textContent = `${itemCount} items | ${favorites} favorites | ${selected} selected | ${moved} positions changed`;
  lastChange.textContent = listState.lastChange;
}

function createItems(): ListItemData[] {
  const items: ListItemData[] = [];
  const parents = [{ children: items, depth: 0, path: "" }];

  for (let index = 0; index < itemCount; index++) {
    // Establish a four-level branch before distributing the remaining items randomly.
    const parentIndex =
      index < maxDepth ? parents.length - 1 : Math.floor(Math.random() * parents.length);
    const parent = parents[parentIndex]!;
    const position = parent.children.length + 1;
    const path = parent.path ? `${parent.path}.${position}` : `${position}`;
    const depth = parent.depth + 1;
    const item: ListItemData = {
      label: `Item ${path}`,
      description: `Original position: ${position} | Parent: ${parent.path ? `Item ${parent.path}` : "root list"} | Level: ${depth}`,
      value: `item-${index + 1}`,
      favorite: false,
      selected: false,
      children: [],
    };
    parent.children.push(item);

    if (depth < maxDepth) {
      parents.push({ children: item.children, depth, path });
    }
  }

  return items;
}

function createList(items: ListItemData[], group: string, label: string): HTMLCalciteListElement {
  const list = document.createElement("calcite-list");
  list.label = label;
  list.group = group;
  list.displayMode = "nested";
  list.dragEnabled = true;
  list.selectionMode = "multiple";
  itemsByList.set(list, items);
  list.append(...items.map((item) => createListItem(item)));
  return list;
}

function createListItem(data: ListItemData): HTMLCalciteListItemElement {
  itemsByValue.set(data.value, data);
  const item = document.createElement("calcite-list-item");
  item.label = data.children.length ? `${data.label} (group)` : data.label;
  item.value = data.value;
  item.description = data.description;
  item.selected = data.selected;
  item.expanded = true;

  const actionMenu = document.createElement("calcite-action-menu");
  actionMenu.slot = "actions-end";
  actionMenu.label = `Actions for ${data.label}`;
  actionMenu.placement = "bottom-end";

  const favoriteAction = document.createElement("calcite-action");
  favoriteAction.textEnabled = true;
  favoriteAction.active = data.favorite;
  favoriteAction.icon = data.favorite ? "star-f" : "star";
  favoriteAction.text = `${data.favorite ? "Unfavorite" : "Favorite"} ${data.label}`;
  favoriteAction.addEventListener("click", () => {
    data.favorite = !data.favorite;
    favoriteAction.active = data.favorite;
    favoriteAction.icon = data.favorite ? "star-f" : "star";
    favoriteAction.text = `${data.favorite ? "Unfavorite" : "Favorite"} ${data.label}`;
    listState.lastChange = `${data.favorite ? "Favorited" : "Unfavorited"} ${data.label}.`;
    renderState();
  });

  const descriptionAction = document.createElement("calcite-action");
  descriptionAction.textEnabled = true;
  descriptionAction.icon = "information";
  descriptionAction.active = true;
  descriptionAction.text = `Hide description for ${data.label}`;
  descriptionAction.addEventListener("click", () => {
    descriptionAction.active = !descriptionAction.active;
    item.description = descriptionAction.active ? data.description : undefined;
    descriptionAction.text = `${descriptionAction.active ? "Hide" : "Show"} description for ${data.label}`;
  });

  actionMenu.append(favoriteAction, descriptionAction);
  item.append(actionMenu);
  if (data.children.length) {
    item.append(createList(data.children, data.value, `${data.label} children`));
  }
  return item;
}
