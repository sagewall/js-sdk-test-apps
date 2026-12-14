import { createDefaultControlPointsGeoreference } from "@arcgis/core/applications/MapViewer/mediaUtils.js";
import * as reactiveUtils from "@arcgis/core/core/reactiveUtils.js";
import type Extent from "@arcgis/core/geometry/Extent.js";
import type Item from "@arcgis/core/layerList/Item.js";
import type GroupLayer from "@arcgis/core/layers/GroupLayer.js";
import type Layer from "@arcgis/core/layers/Layer.js";
import MediaLayer from "@arcgis/core/layers/MediaLayer.js";
import type Sublayer from "@arcgis/core/layers/support/Sublayer.js";
import type SubtypeSublayer from "@arcgis/core/layers/support/SubtypeSublayer.js";
import ControlPointsGeoreference from "@arcgis/core/layers/support/ControlPointsGeoreference.js";
import ImageElement from "@arcgis/core/layers/support/ImageElement.js";
import PortalItem from "@arcgis/core/portal/PortalItem.js";
import type MediaLayerInteractionOptions from "@arcgis/core/views/3d/layers/support/MediaLayerInteractionOptions.js";
import type MediaLayerView from "@arcgis/core/views/layers/MediaLayerView.js";
import WebMap from "@arcgis/core/WebMap.js";
import "@arcgis/map-components/components/arcgis-layer-list";
import type { ArcgisLayerList } from "@arcgis/map-components/components/arcgis-layer-list";
import "@arcgis/map-components/components/arcgis-map";
import type { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-search";
import type { ArcgisSearch } from "@arcgis/map-components/components/arcgis-search";
import "@arcgis/map-components/components/arcgis-zoom";
import "@esri/calcite-components/components/calcite-action";
import "@esri/calcite-components/components/calcite-action-bar";
import "@esri/calcite-components/components/calcite-block";
import "@esri/calcite-components/components/calcite-button";
import "@esri/calcite-components/components/calcite-dialog";
import "@esri/calcite-components/components/calcite-input-number";
import "@esri/calcite-components/components/calcite-input-text";
import "@esri/calcite-components/components/calcite-label";
import "@esri/calcite-components/components/calcite-link";
import "@esri/calcite-components/components/calcite-loader";
import "@esri/calcite-components/components/calcite-notice";
import "@esri/calcite-components/components/calcite-panel";
import "@esri/calcite-components/components/calcite-segmented-control";
import "@esri/calcite-components/components/calcite-segmented-control-item";
import "@esri/calcite-components/components/calcite-shell";
import "@esri/calcite-components/components/calcite-shell-panel";
import "@esri/calcite-components/components/calcite-slider";
import "@esri/calcite-components/components/calcite-switch";
import { createLatestWinsAsyncSetter } from "./interactive-state";
import { loadPortalLayer } from "./load-portal-layer";
import { loadWebMap } from "./load-webmap";
import { createPortal } from "./portal-item";
import "./style.css";

// ------------------------------
// Constants
// ------------------------------

const CONTROL_POINT_HISTORY_LIMIT = 10;
const CONTROL_POINT_INDEXES = [0, 1, 2, 3] as const;
const EXTENT_EXPAND_FACTOR = 1.2;

// ------------------------------
// Types
// ------------------------------

type AppState = {
  selectedMediaLayer: MediaLayer | null;
};

type ControlPointCoordinateSnapshot = {
  x: number;
  y: number;
};

type ControlPointInputRow = {
  row: HTMLDivElement;
  xInput: HTMLCalciteInputNumberElement;
  yInput: HTMLCalciteInputNumberElement;
};

type ControlPointSection = {
  emptyMessage: HTMLParagraphElement;
  rows: ControlPointInputRow[];
};

type ControlPointSnapshot = {
  mapPoint: ControlPointCoordinateSnapshot | null;
  sourcePoint: ControlPointCoordinateSnapshot | null;
};

type ControlPointsSnapshot = ControlPointSnapshot[];

type ControlPointType = "map" | "source";

type SaveMode = "create" | "overwrite";

type ToolType = "transform" | "reshape";

// ------------------------------
// DOM references and derived UI state
// ------------------------------

const addMediaError = document.querySelector<HTMLCalciteNoticeElement>("#add-media-error")!;
const addMediaErrorMessage = document.querySelector<HTMLDivElement>("#add-media-error-message")!;
const addMediaLayerPanel =
  document.querySelector<HTMLCalcitePanelElement>("#add-media-layer-panel")!;
const addPortalLayerButton = document.querySelector<HTMLCalciteButtonElement>("#add-portal-layer")!;
const addPortalLayerMessage = document.querySelector<HTMLDivElement>("#add-portal-layer-message")!;
const addPortalLayerNotice = document.querySelector<HTMLCalciteNoticeElement>(
  "#add-portal-layer-notice",
)!;
const addPortalLayerPanel =
  document.querySelector<HTMLCalcitePanelElement>("#add-portal-layer-panel")!;
const addPortalLayerTitle = document.querySelector<HTMLDivElement>("#add-portal-layer-title")!;
const cancelAddMediaLayerButton =
  document.querySelector<HTMLCalciteButtonElement>("#cancel-add-media-layer")!;
const chooseMediaFileButton =
  document.querySelector<HTMLCalciteButtonElement>("#choose-media-file")!;
const createMediaLayerButton =
  document.querySelector<HTMLCalciteButtonElement>("#create-media-layer")!;
const editMediaPanel = document.querySelector<HTMLCalcitePanelElement>("#edit-media-panel")!;
const editMediaToolSegmentedControl = document.querySelector<HTMLCalciteSegmentedControlElement>(
  "#edit-media-tool-segmented-control",
)!;
const editSourcePointsSwitch = document.querySelector<HTMLCalciteSwitchElement>(
  "#edit-source-points-switch",
)!;
const layerItemIdInput = document.querySelector<HTMLCalciteInputTextElement>("#layer-item-id")!;
const layerListElement = document.querySelector<ArcgisLayerList>("arcgis-layer-list")!;
const layerPortalUrlInput =
  document.querySelector<HTMLCalciteInputTextElement>("#layer-portal-url")!;
const loadWebMapButton = document.querySelector<HTMLCalciteButtonElement>("#load-webmap")!;
const loadWebMapMessage = document.querySelector<HTMLDivElement>("#load-webmap-message")!;
const loadWebMapNotice = document.querySelector<HTMLCalciteNoticeElement>("#load-webmap-notice")!;
const loadWebMapPanel = document.querySelector<HTMLCalcitePanelElement>("#load-webmap-panel")!;
const loadWebMapTitle = document.querySelector<HTMLDivElement>("#load-webmap-title")!;
const locationSearch = document.querySelector<ArcgisSearch>("#media-location-search")!;
const mapControlPointsGrid = document.querySelector<HTMLDivElement>("#map-control-points-grid")!;
const mapElement = document.querySelector<ArcgisMap>("arcgis-map")!;
const mapPointsSection = document.querySelector<HTMLCalciteBlockElement>("#map-points-section")!;
const mediaFileInput = document.querySelector<HTMLInputElement>("#media-file-input")!;
const mediaUrlInput = document.querySelector<HTMLCalciteInputTextElement>("#new-media-url")!;
const opacitySlider = document.querySelector<HTMLCalciteSliderElement>("#media-opacity-slider")!;
const redoControlPointEditsButton = document.querySelector<HTMLCalciteButtonElement>(
  "#redo-control-point-edits",
)!;
const reshapePointControls = document.querySelector<HTMLDivElement>("#reshape-point-controls")!;
const saveErrorMessage = document.querySelector<HTMLDivElement>("#save-error-message")!;
const saveErrorNotice = document.querySelector<HTMLCalciteNoticeElement>("#save-error-notice")!;
const saveLoader = document.querySelector<HTMLCalciteLoaderElement>("#save-loader")!;
const saveNewWebMapButton = document.querySelector<HTMLCalciteButtonElement>("#save-new-webmap")!;
const savePortalControls = document.querySelector<HTMLDivElement>("#save-portal-controls")!;
const savePortalUrlInput = document.querySelector<HTMLCalciteInputTextElement>("#save-portal-url")!;
const saveResultsDialog = document.querySelector<HTMLCalciteDialogElement>("#save-results-dialog")!;
const saveSuccessLink = document.querySelector<HTMLCalciteLinkElement>("#save-success-link")!;
const saveSuccessNotice = document.querySelector<HTMLCalciteNoticeElement>("#save-success-notice")!;
const saveSuccessTitle = document.querySelector<HTMLDivElement>("#save-success-title")!;
const saveWebMapButton = document.querySelector<HTMLCalciteButtonElement>("#save-webmap")!;
const saveWebMapPanel = document.querySelector<HTMLCalcitePanelElement>("#save-webmap-panel")!;
const shellPanelEnd = document.querySelector<HTMLCalciteShellPanelElement>("#shell-panel-end")!;
const showAddMediaLayerAction = document.querySelector<HTMLCalciteActionElement>(
  "#show-add-media-layer-action",
)!;
const showAddPortalLayerAction = document.querySelector<HTMLCalciteActionElement>(
  "#show-add-portal-layer-action",
)!;
const showEditMediaAction =
  document.querySelector<HTMLCalciteActionElement>("#show-edit-media-action")!;
const showLoadWebMapAction = document.querySelector<HTMLCalciteActionElement>(
  "#show-load-webmap-action",
)!;
const showSaveWebMapAction = document.querySelector<HTMLCalciteActionElement>(
  "#show-save-webmap-action",
)!;
const sourceControlPointsGrid = document.querySelector<HTMLDivElement>(
  "#source-control-points-grid",
)!;
const sourcePointsSection =
  document.querySelector<HTMLCalciteBlockElement>("#source-points-section")!;
const undoControlPointEditsButton = document.querySelector<HTMLCalciteButtonElement>(
  "#undo-control-point-edits",
)!;
const webMapItemIdInput = document.querySelector<HTMLCalciteInputTextElement>("#webmap-item-id")!;
const webMapPortalUrlInput =
  document.querySelector<HTMLCalciteInputTextElement>("#webmap-portal-url")!;
const webMapTitleInput = document.querySelector<HTMLCalciteInputTextElement>(
  "#webmap-title-input-text",
)!;

renderControlPointRows();

const controlPointSections = [
  getControlPointSection("map"),
  getControlPointSection("source"),
] as const;
const [mapControlPointSection, sourceControlPointSection] = controlPointSections;
const setInteractiveLayer = createLatestWinsAsyncSetter<MediaLayer | null>(applyInteractiveLayer);
const state: AppState = {
  selectedMediaLayer: null,
};
const workspaceActions = [
  showLoadWebMapAction,
  showAddPortalLayerAction,
  showAddMediaLayerAction,
  showEditMediaAction,
  showSaveWebMapAction,
];
const workspacePanels = [
  loadWebMapPanel,
  addPortalLayerPanel,
  addMediaLayerPanel,
  editMediaPanel,
  saveWebMapPanel,
];

// ------------------------------
// Mutable runtime state
// ------------------------------

const mediaObjectUrls = new WeakMap<MediaLayer, string>();
const portalLayerUrls = new WeakMap<Layer, string>();

let activeMediaLoad: AbortController | null = null;
let controlPointRedoStack: ControlPointsSnapshot[] = [];
let controlPointsWatchHandle: ReturnType<typeof reactiveUtils.watch> | null = null;
let controlPointUndoStack: ControlPointsSnapshot[] = [];
let isApplyingControlPointHistory = false;
let isWebMapOperationPending = false;
let mediaLayerCount = 0;
let webMap = new WebMap({
  basemap: "streets-vector",
});

// ------------------------------
// Initial app setup
// ------------------------------

opacitySlider.labelFormatter = (value) => value.toFixed(0);

mapElement.map = webMap;
await mapElement.viewOnReady();
updateSaveWebMapControls();

layerListElement.listItemCreatedFunction = (event) => {
  event.item.actionsSections = [
    [
      {
        id: "zoom-to-layer",
        icon: "zoom-out-fixed",
        title: "Zoom to layer",
        type: "button",
      },
      ...(event.item.layer?.type === "media"
        ? [
            {
              id: "reposition-media-layer",
              icon: "move" as const,
              title: "Reposition layer",
              type: "button" as const,
            },
          ]
        : []),
      {
        id: "remove-layer",
        icon: "trash",
        title: "Remove layer",
        type: "button",
      },
    ],
  ];
};

mapElement.view.addHandles(
  reactiveUtils.watch(
    () => {
      const source = getSelectedMediaLayer()?.source;
      return source instanceof ImageElement ? source.opacity : null;
    },
    (opacity) => {
      opacitySlider.disabled = opacity === null;
      opacitySlider.value = (opacity ?? 1) * 100;
    },
    { initial: true },
  ),
);

// ------------------------------
// Event listeners and handlers
// ------------------------------

addMediaLayerPanel.addEventListener("calcitePanelClose", () => {
  closeWorkspacePanels();
  void setInteractiveLayer(null);
});

addPortalLayerButton.addEventListener("click", async () => {
  if (isWebMapOperationPending) return;
  setWebMapOperationPending(true);
  addPortalLayerButton.loading = true;
  addPortalLayerNotice.kind = "info";
  addPortalLayerTitle.textContent = "Adding layer";
  addPortalLayerMessage.textContent = "Connecting to the portal and loading the layer.";
  addPortalLayerNotice.open = true;
  let layer: Layer | undefined;
  try {
    layer = await loadPortalLayer(layerPortalUrlInput.value, layerItemIdInput.value);
    webMap.add(layer);
    await mapElement.whenLayerView(layer);
    portalLayerUrls.set(layer, createPortal(layerPortalUrlInput.value).url);
    addPortalLayerNotice.kind = "success";
    addPortalLayerTitle.textContent = "Layer added";
    addPortalLayerMessage.textContent = layer.title ?? "Portal layer";
  } catch (error) {
    if (layer) {
      webMap.remove(layer);
      layer.destroy();
    }
    console.error("Failed to add portal layer:", error);
    addPortalLayerNotice.kind = "danger";
    addPortalLayerTitle.textContent = "Unable to add layer";
    addPortalLayerMessage.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    addPortalLayerButton.loading = false;
    setWebMapOperationPending(false);
  }
});

addPortalLayerPanel.addEventListener("calcitePanelClose", closeWorkspacePanels);

cancelAddMediaLayerButton.addEventListener("click", () => {
  closeWorkspacePanels();
  void setInteractiveLayer(null);
});

chooseMediaFileButton.addEventListener("click", () => mediaFileInput.click());

createMediaLayerButton.addEventListener("click", () => {
  const mediaUrl = mediaUrlInput.value.trim();
  if (mediaUrl) void addMedia(mediaUrl);
});

document.addEventListener("dragover", preventFileNavigation);

document.addEventListener("drop", preventFileNavigation);

editMediaPanel.addEventListener("calcitePanelClose", () => {
  closeWorkspacePanels();
  void setInteractiveLayer(null);
});

editMediaToolSegmentedControl.addEventListener("calciteSegmentedControlChange", async () => {
  if (!state.selectedMediaLayer) {
    return;
  }

  const nextTool = editMediaToolSegmentedControl.value as ToolType | undefined;
  if (!nextTool) {
    return;
  }

  try {
    const layerView = await getLayerView(state.selectedMediaLayer);
    layerView.interactionOptions.tool = nextTool;
    setSelectedTool(nextTool);

    if (nextTool === "reshape") {
      startControlPointsWatcher(state.selectedMediaLayer);
      refreshReshapePointUi(state.selectedMediaLayer);
      await syncEditSourcePointsSwitch(state.selectedMediaLayer);
    } else {
      stopControlPointsWatcher();
      clearControlPointDisplay();
    }
  } catch (error) {
    console.error("Failed to update media tool:", error);
  }
});

editSourcePointsSwitch.addEventListener("calciteSwitchChange", async () => {
  const layer = state.selectedMediaLayer;
  if (!layer) {
    return;
  }

  try {
    const layerView = await getLayerView(layer);
    setReshapeEditSourcePoints(layerView, editSourcePointsSwitch.checked);
    syncControlPointSectionExpansion();
  } catch (error) {
    console.error("Failed to update source point editing option:", error);
    await syncEditSourcePointsSwitch(layer);
  }
});

layerItemIdInput.addEventListener("calciteInputTextInput", updateAddPortalLayerControls);

layerListElement.addEventListener("arcgisSelectedItemsChange", () => {
  if (isWebMapOperationPending) return;
  const previousSelectedMediaLayerId = state.selectedMediaLayer?.id ?? null;
  state.selectedMediaLayer = getSelectedMediaLayer();
  const selectedMediaLayerId = state.selectedMediaLayer?.id ?? null;

  if (previousSelectedMediaLayerId !== selectedMediaLayerId) {
    resetControlPointHistory();
  }

  const isEditMediaPanelOpen = !editMediaPanel.closed && showEditMediaAction.active;

  if (!state.selectedMediaLayer) {
    showEditMediaAction.hidden = true;
    showEditMediaAction.disabled = true;
    closeWorkspacePanels();
    void setInteractiveLayer(null);
    resetEditControls();
    return;
  }

  showEditMediaAction.hidden = false;
  showEditMediaAction.disabled = false;

  if (isEditMediaPanelOpen) {
    void setInteractiveLayer(state.selectedMediaLayer);
    void syncEditControls();
    return;
  }

  void setInteractiveLayer(null);
});

layerListElement.addEventListener("arcgisTriggerAction", async (event) => {
  const layer = event.detail.item.layer;
  if (!layer) {
    console.error("Cannot execute layer action: the list item has no layer.");
    return;
  }

  switch (event.detail.action.id) {
    case "zoom-to-layer":
      await zoomToLayer(layer);
      break;
    case "reposition-media-layer":
      if (layer.type === "media") {
        await repositionLayer(layer as MediaLayer);
      }
      break;
    case "remove-layer":
      removeLayer(layer);
      break;
  }
});

layerPortalUrlInput.addEventListener("calciteInputTextInput", updateAddPortalLayerControls);

loadWebMapButton.addEventListener("click", async () => {
  if (isWebMapOperationPending) return;
  setWebMapOperationPending(true);
  loadWebMapButton.loading = true;
  loadWebMapNotice.kind = "info";
  loadWebMapTitle.textContent = "Loading WebMap";
  loadWebMapMessage.textContent = "Connecting to the portal and loading map content.";
  loadWebMapNotice.open = true;
  let candidate: WebMap | undefined;
  try {
    candidate = await loadWebMap(webMapPortalUrlInput.value, webMapItemIdInput.value);
    await setInteractiveLayer(null);
    const previous = webMap;
    const previousViewpoint = mapElement.view.viewpoint.clone();
    mapElement.map = candidate;
    try {
      await mapElement.viewOnReady();
      if (candidate.initialViewProperties.viewpoint) {
        await mapElement.view.goTo(candidate.initialViewProperties.viewpoint, { animate: false });
      }
    } catch (error) {
      mapElement.map = previous;
      mapElement.view.viewpoint = previousViewpoint;
      throw error;
    }
    webMap = candidate;
    candidate = undefined;
    layerListElement.selectedItems.removeAll();
    state.selectedMediaLayer = null;
    showEditMediaAction.hidden = true;
    resetControlPointHistory();
    resetEditControls();
    previous.allLayers.forEach((layer) => {
      if (!(layer instanceof MediaLayer)) return;
      const objectUrl = mediaObjectUrls.get(layer);
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        mediaObjectUrls.delete(layer);
      }
    });
    previous.destroy();
    webMapTitleInput.value = webMap.portalItem?.title ?? "Media Layer WebMap";
    loadWebMapNotice.kind = "success";
    loadWebMapTitle.textContent = "WebMap loaded";
    loadWebMapMessage.textContent = webMapTitleInput.value;
  } catch (error) {
    console.error("Failed to load WebMap:", error);
    loadWebMapNotice.kind = "danger";
    loadWebMapTitle.textContent = "Unable to load WebMap";
    loadWebMapMessage.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    candidate?.destroy();
    loadWebMapButton.loading = false;
    setWebMapOperationPending(false);
  }
});

loadWebMapPanel.addEventListener("calcitePanelClose", closeWorkspacePanels);

mapElement.addEventListener("dragover", (event) => {
  if (
    addMediaLayerPanel.closed ||
    shellPanelEnd.collapsed ||
    !event.dataTransfer?.types.includes("Files")
  )
    return;
  event.preventDefault();
  event.dataTransfer.dropEffect = activeMediaLoad ? "none" : "copy";
});

mapElement.addEventListener("drop", (event) => {
  if (
    addMediaLayerPanel.closed ||
    shellPanelEnd.collapsed ||
    !event.dataTransfer?.types.includes("Files")
  )
    return;
  event.preventDefault();
  if (activeMediaLoad) {
    showAddMediaError("Wait for the current image to finish loading.");
    return;
  }
  void setInteractiveLayer(null);
  void addMediaFiles(event.dataTransfer.files);
});

mediaFileInput.addEventListener("change", () => {
  const files = Array.from(mediaFileInput.files ?? []);
  mediaFileInput.value = "";
  if (files.length) void addMediaFiles(files);
});

mediaUrlInput.addEventListener("calciteInputTextInput", () => {
  updateAddMediaControls();
});

opacitySlider.addEventListener("calciteSliderInput", () => {
  const source = getSelectedMediaLayer()?.source;
  // Editing shortcuts change the image's opacity rather than the layer's.
  if (source instanceof ImageElement) {
    source.opacity = Number(opacitySlider.value) / 100;
  }
});

redoControlPointEditsButton.addEventListener("click", () => {
  void redoControlPointEdits();
});

saveNewWebMapButton.addEventListener("click", () => {
  void saveWebMap("create");
});

saveResultsDialog.addEventListener("calciteDialogClose", resetSaveDialog);

saveWebMapButton.addEventListener("click", () => {
  void saveWebMap(webMap.portalItem?.id ? "overwrite" : "create");
});

saveWebMapPanel.addEventListener("calcitePanelClose", () => {
  closeWorkspacePanels();
  void setInteractiveLayer(null);
});

showAddMediaLayerAction.addEventListener("click", () => {
  void setInteractiveLayer(null);
  toggleWorkspacePanel(showAddMediaLayerAction, addMediaLayerPanel);
});

showAddPortalLayerAction.addEventListener("click", () => {
  void setInteractiveLayer(null);
  toggleWorkspacePanel(showAddPortalLayerAction, addPortalLayerPanel);
});

showEditMediaAction.addEventListener("click", async () => {
  const selectedMediaLayer = getSelectedMediaLayer();
  if (selectedMediaLayer) {
    state.selectedMediaLayer = selectedMediaLayer;
  }

  if (!state.selectedMediaLayer) {
    return;
  }

  const wasOpen = !editMediaPanel.closed && showEditMediaAction.active;
  toggleWorkspacePanel(showEditMediaAction, editMediaPanel);

  if (wasOpen) {
    await setInteractiveLayer(null);
    return;
  }

  await setInteractiveLayer(state.selectedMediaLayer);
  await syncEditControls();
});

showLoadWebMapAction.addEventListener("click", () => {
  void setInteractiveLayer(null);
  toggleWorkspacePanel(showLoadWebMapAction, loadWebMapPanel);
});

showSaveWebMapAction.addEventListener("click", () => {
  void setInteractiveLayer(null);
  updateSaveWebMapControls();
  toggleWorkspacePanel(showSaveWebMapAction, saveWebMapPanel);
});

undoControlPointEditsButton.addEventListener("click", () => {
  void undoControlPointEdits();
});

webMapItemIdInput.addEventListener("calciteInputTextInput", updateLoadWebMapControls);

webMapPortalUrlInput.addEventListener("calciteInputTextInput", updateLoadWebMapControls);

webMapTitleInput.addEventListener("calciteInputTextInput", updateSaveWebMapControls);

// ------------------------------
// Functions
// ------------------------------

async function addMedia(source: string | File) {
  if (activeMediaLoad) return;
  const load = new AbortController();
  activeMediaLoad = load;
  addMediaError.open = false;
  createMediaLayerButton.loading = typeof source === "string";
  chooseMediaFileButton.loading = source instanceof File;
  updateAddMediaControls();

  let objectUrl: string | undefined;
  try {
    objectUrl = source instanceof File ? URL.createObjectURL(source) : undefined;
    const imageElement = new ImageElement({
      image: typeof source === "string" ? source : objectUrl,
    });
    load.signal.addEventListener("abort", () => imageElement.cancelLoad(), { once: true });
    imageElement.georeference = await createDefaultControlPointsGeoreference(
      imageElement,
      getVisibleExtent().expand(EXTENT_EXPAND_FACTOR),
    );
    if (load.signal.aborted) return;

    const layer = new MediaLayer({
      source: imageElement,
      title: buildMediaLayerTitle(
        typeof source === "string" ? source : source.name,
        source instanceof File,
      ),
      opacity: 1,
    });

    webMap.layers.add(layer);
    if (objectUrl) {
      mediaObjectUrls.set(layer, objectUrl);
      objectUrl = undefined;
    }
    state.selectedMediaLayer = layer;
    showEditMediaAction.disabled = false;

    resetAddPanel();
    const item = await reactiveUtils.whenOnce(() =>
      layerListElement.operationalItems.find((item) => item.layer === layer),
    );
    layerListElement.selectedItems.removeAll();
    layerListElement.selectedItems.add(item);
    showPanel(showEditMediaAction, editMediaPanel);
    await setInteractiveLayer(layer);
    await syncEditControls();
  } catch (error) {
    if (load.signal.aborted) return;
    console.error("Failed to add media layer:", error);
    const message = error instanceof Error ? error.message : String(error);
    showAddMediaError(
      source instanceof File ? `Could not load ${source.name}. ${message}` : message,
    );
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (activeMediaLoad === load) cancelMediaLoad();
  }
}

async function addMediaFiles(files: File[] | FileList) {
  if (activeMediaLoad) return;
  if (files.length !== 1) {
    showAddMediaError("Choose or drop exactly one image.");
    return;
  }
  await addMedia(files[0]);
}

async function applyControlPointEdits() {
  const layer = state.selectedMediaLayer;
  if (!layer) {
    return;
  }

  const georeference = getControlPointsGeoreference(layer);
  const controlPoints = georeference?.controlPoints;
  if (!georeference || !controlPoints?.length) {
    return;
  }

  const beforeSnapshot = isApplyingControlPointHistory
    ? null
    : getControlPointsSnapshot(controlPoints);

  CONTROL_POINT_INDEXES.forEach((index) => {
    const sectionRows = {
      map: mapControlPointSection.rows.at(index),
      source: sourceControlPointSection.rows.at(index),
    };
    const controlPoint = controlPoints.at(index);

    if (!controlPoint || !sectionRows.map || !sectionRows.source) {
      return;
    }

    updateMapPointFromRow(controlPoint, sectionRows.map);
    updateSourcePointFromRow(controlPoint, sectionRows.source);
  });

  if (!isApplyingControlPointHistory && beforeSnapshot) {
    const afterSnapshot = getControlPointsSnapshot(controlPoints);

    if (!areControlPointsSnapshotsEqual(beforeSnapshot, afterSnapshot)) {
      controlPointRedoStack = [];
      pushControlPointUndoSnapshot(beforeSnapshot);
      updateControlPointHistoryButtons();
    }
  }

  await refreshInteractiveEditState(layer);
}

function applyControlPointsSnapshot(
  controlPoints: NonNullable<ControlPointsGeoreference["controlPoints"]>,
  snapshot: ControlPointsSnapshot,
) {
  CONTROL_POINT_INDEXES.forEach((index) => {
    const controlPoint = controlPoints.at(index);
    const snapshotControlPoint = snapshot.at(index);

    if (!controlPoint || !snapshotControlPoint) {
      return;
    }

    const mapPoint = controlPoint.mapPoint;
    if (mapPoint && snapshotControlPoint.mapPoint) {
      mapPoint.x = snapshotControlPoint.mapPoint.x;
      mapPoint.y = snapshotControlPoint.mapPoint.y;
    }

    if (snapshotControlPoint.sourcePoint) {
      controlPoint.sourcePoint = {
        x: snapshotControlPoint.sourcePoint.x,
        y: snapshotControlPoint.sourcePoint.y,
      };
    }
  });
}

async function applyEditStateToLayer(layer: MediaLayer) {
  const layerView = await getLayerView(layer);
  const currentTool = layerView.interactionOptions.tool as ToolType | undefined;
  layerView.interactionOptions.tool = currentTool ?? "transform";
}

async function applyInteractiveLayer(targetLayer: MediaLayer | null) {
  const layers = webMap.layers.toArray();

  await Promise.all(
    layers.map(async (layer) => {
      if (!(layer instanceof MediaLayer)) {
        return;
      }

      const layerView = await getLayerView(layer);
      const isTarget = !!targetLayer && layer.id === targetLayer.id;
      layerView.interactive = isTarget;

      if (isTarget) {
        ensureSelectedElement(layer, layerView);
      }
    }),
  );

  if (!targetLayer) {
    stopControlPointsWatcher();
    clearControlPointDisplay();
  }
}

function areControlPointsSnapshotsEqual(left: ControlPointsSnapshot, right: ControlPointsSnapshot) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((leftControlPoint, index) => {
    const rightControlPoint = right.at(index);
    if (!rightControlPoint) {
      return false;
    }

    return (
      areCoordinateSnapshotsEqual(leftControlPoint.mapPoint, rightControlPoint.mapPoint) &&
      areCoordinateSnapshotsEqual(leftControlPoint.sourcePoint, rightControlPoint.sourcePoint)
    );
  });
}

function areCoordinateSnapshotsEqual(
  left: ControlPointCoordinateSnapshot | null,
  right: ControlPointCoordinateSnapshot | null,
) {
  if (!left && !right) {
    return true;
  }

  if (!left || !right) {
    return false;
  }

  return left.x === right.x && left.y === right.y;
}

function buildMediaLayerTitle(mediaUrl: string, isFile = false): string {
  mediaLayerCount += 1;
  const fallback = `Media Layer ${mediaLayerCount}`;

  if (isFile) return `${fallback}: ${mediaUrl}`;

  try {
    const parsedUrl = new URL(mediaUrl);
    const fileName = parsedUrl.pathname.split("/").pop();

    return fileName ? `Media Layer ${mediaLayerCount}: ${decodeURIComponent(fileName)}` : fallback;
  } catch {
    return fallback;
  }
}

function cancelMediaLoad() {
  if (!activeMediaLoad) return;
  activeMediaLoad.abort();
  activeMediaLoad = null;
  createMediaLayerButton.loading = false;
  chooseMediaFileButton.loading = false;
  updateAddMediaControls();
}

function clearControlPointDisplay() {
  controlPointSections.forEach(clearControlPointSection);
}

function clearControlPointSection(section: ControlPointSection) {
  section.emptyMessage.hidden = false;

  section.rows.forEach((inputRow) => {
    inputRow.row.hidden = true;
    inputRow.xInput.value = "";
    inputRow.yInput.value = "";
  });
}

function closeWorkspacePanels() {
  cancelMediaLoad();
  workspaceActions.forEach((action) => {
    action.active = false;
  });

  workspacePanels.forEach((panel) => {
    panel.closed = true;
  });

  shellPanelEnd.collapsed = true;
}

function createControlPointRow(type: ControlPointType, index: number) {
  const row = document.createElement("div");
  row.className = "control-point-row";
  row.id = `${type}-control-point-row-${index}`;

  const title = document.createElement("div");
  title.className = "control-point-title";
  title.textContent = `Point ${index + 1}`;

  const xLabel = createCoordinateField(type, index, "x");
  const yLabel = createCoordinateField(type, index, "y");

  row.append(title, xLabel, yLabel);
  return row;
}

function createCoordinateField(type: ControlPointType, index: number, axis: "x" | "y") {
  const label = document.createElement("calcite-label");
  label.scale = "s";
  label.textContent = axis.toUpperCase();

  const input = document.createElement("calcite-input-number");
  input.id = `${type}-control-point-${index}-${axis}`;
  input.integer = true;
  input.scale = "s";
  input.step = 1;
  input.addEventListener("calciteInputNumberChange", () => {
    void applyControlPointEdits();
  });

  label.append(input);
  return label;
}

function ensureSelectedElement(layer: MediaLayer, layerView: MediaLayerView) {
  if (layerView.selectedElement) {
    return;
  }

  const source = layer.source;
  if (source instanceof ImageElement) {
    layerView.selectedElement = source;
    return;
  }

  if (source && typeof source === "object" && "elements" in source) {
    const firstElement = source.elements?.at?.(0);
    if (firstElement) {
      layerView.selectedElement = firstElement;
    }
  }
}

function formatCoordinateValue(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) {
    return "";
  }

  return Math.round(value).toString();
}

function getControlPointSection(type: ControlPointType): ControlPointSection {
  return {
    emptyMessage: document.querySelector<HTMLParagraphElement>(`#${type}-control-points-empty`)!,
    rows: CONTROL_POINT_INDEXES.map((index) => ({
      row: document.querySelector<HTMLDivElement>(`#${type}-control-point-row-${index}`)!,
      xInput: document.querySelector<HTMLCalciteInputNumberElement>(
        `#${type}-control-point-${index}-x`,
      )!,
      yInput: document.querySelector<HTMLCalciteInputNumberElement>(
        `#${type}-control-point-${index}-y`,
      )!,
    })),
  };
}

function getControlPointsGeoreference(layer: MediaLayer): ControlPointsGeoreference | null {
  const source = layer.source;
  if (!source || typeof source !== "object" || !("georeference" in source)) {
    return null;
  }

  const georeference = (source as { georeference?: unknown }).georeference;
  return georeference instanceof ControlPointsGeoreference ? georeference : null;
}

function getControlPointsSnapshot(
  controlPoints: NonNullable<ControlPointsGeoreference["controlPoints"]>,
): ControlPointsSnapshot {
  return controlPoints.map((controlPoint) => ({
    mapPoint: controlPoint.mapPoint
      ? {
          x: controlPoint.mapPoint.x,
          y: controlPoint.mapPoint.y,
        }
      : null,
    sourcePoint: controlPoint.sourcePoint
      ? {
          x: controlPoint.sourcePoint.x,
          y: controlPoint.sourcePoint.y,
        }
      : null,
  }));
}

async function getLayerView(layer: MediaLayer): Promise<MediaLayerView> {
  return (await mapElement.view.whenLayerView(layer)) as MediaLayerView;
}

function getMediaLayerInteractionOptions(layerView: MediaLayerView) {
  return layerView.interactionOptions as MediaLayerInteractionOptions;
}

function getNextCoordinateValue(currentValue: number, rawValue: string) {
  const parsedValue = Number.parseFloat(rawValue);
  return Number.isNaN(parsedValue) ? currentValue : parsedValue;
}

function getRequiredSavePortalUrl(): string | null {
  if (webMap.portalItem?.id) return webMap.portalItem.portal.url;
  for (const layer of webMap.layers) {
    const url = portalLayerUrls.get(layer);
    if (url) return url;
  }
  return null;
}

function getReshapeEditSourcePoints(layerView: MediaLayerView): boolean {
  const reshapeOptions = getMediaLayerInteractionOptions(layerView).reshapeOptions;

  return reshapeOptions?.editSourcePoints ?? true;
}

function getSelectedMediaLayer(): MediaLayer | null {
  const selectedItem: Item | undefined = layerListElement.selectedItems?.at(0);
  const layer = selectedItem?.layer;
  return layer instanceof MediaLayer ? layer : null;
}

function getVisibleExtent() {
  return mapElement.visibleArea?.extent?.clone() ?? mapElement.view.extent.clone();
}

function preventFileNavigation(event: DragEvent) {
  if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "none";
}

function pushControlPointUndoSnapshot(snapshot: ControlPointsSnapshot) {
  controlPointUndoStack.push(snapshot);

  if (controlPointUndoStack.length > CONTROL_POINT_HISTORY_LIMIT) {
    controlPointUndoStack.shift();
  }
}

async function redoControlPointEdits() {
  const layer = state.selectedMediaLayer;
  if (!layer || !controlPointRedoStack.length) {
    return;
  }

  const georeference = getControlPointsGeoreference(layer);
  const controlPoints = georeference?.controlPoints;
  if (!controlPoints?.length) {
    resetControlPointHistory();
    return;
  }

  const redoSnapshot = controlPointRedoStack.pop();
  if (!redoSnapshot) {
    return;
  }

  pushControlPointUndoSnapshot(getControlPointsSnapshot(controlPoints));

  isApplyingControlPointHistory = true;

  try {
    applyControlPointsSnapshot(controlPoints, redoSnapshot);
    await refreshInteractiveEditState(layer);
  } finally {
    isApplyingControlPointHistory = false;
  }

  updateControlPointHistoryButtons();
}

async function refreshInteractiveEditState(layer: MediaLayer) {
  await setInteractiveLayer(null);
  await setInteractiveLayer(layer);
  await syncEditControls();
}

function refreshReshapePointUi(layer: MediaLayer) {
  updateControlPointDisplay(layer);
}

function removeLayer(layer: NonNullable<Item["layer"]>) {
  let removed;
  if (layer.type === "sublayer") {
    const sublayer = layer as Sublayer;
    removed = sublayer.parent?.sublayers?.remove(sublayer);
  } else if (layer.type === "subtype-sublayer") {
    const sublayer = layer as SubtypeSublayer;
    removed = sublayer.parent?.sublayers.remove(sublayer);
  } else {
    const mapLayer = layer as Layer;
    const parent = mapLayer.parent;
    if (parent && "type" in parent && parent.type === "group") {
      removed = (parent as GroupLayer).layers.remove(mapLayer);
    } else {
      removed = webMap.layers.remove(mapLayer);
    }
  }
  if (!removed) {
    console.error("Failed to remove layer:", layer.title);
    return;
  }
  if (state.selectedMediaLayer && state.selectedMediaLayer.id === layer.id) {
    state.selectedMediaLayer = null;
    showEditMediaAction.disabled = true;
    showEditMediaAction.active = false;
    editMediaPanel.closed = true;
    resetEditControls();
  }
  if (layer.type === "media") {
    const mediaLayer = layer as MediaLayer;
    const objectUrl = mediaObjectUrls.get(mediaLayer);
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      mediaObjectUrls.delete(mediaLayer);
    }
  }
  updateSaveWebMapControls();
}

function renderControlPointRows() {
  mapControlPointsGrid.replaceChildren(
    ...CONTROL_POINT_INDEXES.map((index) => createControlPointRow("map", index)),
  );
  sourceControlPointsGrid.replaceChildren(
    ...CONTROL_POINT_INDEXES.map((index) => createControlPointRow("source", index)),
  );
}

async function repositionLayer(layer: MediaLayer) {
  try {
    await layer.load();

    const source = layer.source;
    if (!(source instanceof ImageElement)) {
      return;
    }

    const georeference = await createDefaultControlPointsGeoreference(
      source,
      getVisibleExtent().expand(EXTENT_EXPAND_FACTOR),
    );

    source.georeference = georeference;

    const isEditMediaPanelOpen = !editMediaPanel.closed && showEditMediaAction.active;
    const isSelectedMediaLayer = state.selectedMediaLayer?.id === layer.id;

    if (!isSelectedMediaLayer) {
      return;
    }

    resetControlPointHistory();

    if (isEditMediaPanelOpen) {
      await refreshInteractiveEditState(layer);
    }
  } catch (error) {
    console.error("Failed to reposition media layer:", layer.title, error);
  }
}

function resetAddPanel() {
  mediaUrlInput.value = "";
  addMediaError.open = false;
  locationSearch.clear();
  updateAddMediaControls();
}

function resetControlPointHistory() {
  controlPointRedoStack = [];
  controlPointUndoStack = [];
  updateControlPointHistoryButtons();
}

function resetEditControls() {
  editSourcePointsSwitch.checked = true;
  syncControlPointSectionExpansion();
  stopControlPointsWatcher();
  setSelectedTool("transform");
  clearControlPointDisplay();
}

function resetSaveDialog() {
  saveLoader.hidden = false;
  saveSuccessNotice.open = false;
  saveErrorNotice.open = false;
}

async function saveWebMap(mode: SaveMode) {
  if (isWebMapOperationPending) return;
  const previousTitle = webMap.portalItem?.title;
  setWebMapOperationPending(true);
  saveResultsDialog.open = true;
  resetSaveDialog();
  setSaveDialogMode(mode);

  try {
    const portal =
      mode === "create"
        ? createPortal(getRequiredSavePortalUrl() ?? savePortalUrlInput.value)
        : webMap.portalItem?.portal;
    await webMap.updateFrom(mapElement.view);

    const description = "WebMap created with the media-layer sample app.";
    const title = webMapTitleInput.value.trim() || "Media Layer WebMap";

    let item: PortalItem;
    if (mode === "overwrite") {
      if (!webMap.portalItem) {
        throw new Error("No existing portal item available to overwrite.");
      }

      webMap.portalItem.title = title;
      item = await webMap.save();
    } else {
      item = await webMap.saveAs(new PortalItem({ description, portal, title }));
      webMap.portalItem = item;
    }

    const portalUrl = item.portal?.url;
    if (!portalUrl || !item.id) {
      throw new Error("The saved WebMap did not return portal metadata.");
    }

    saveSuccessLink.href = `${portalUrl}/home/item.html?id=${item.id}`;
    saveSuccessLink.textContent = item.title ?? "Open saved WebMap";
    saveLoader.hidden = true;
    saveSuccessNotice.open = true;
  } catch (error) {
    if (mode === "overwrite" && webMap.portalItem) webMap.portalItem.title = previousTitle;
    saveLoader.hidden = true;
    saveErrorMessage.textContent = error instanceof Error ? error.message : String(error);
    saveErrorNotice.open = true;
  } finally {
    setWebMapOperationPending(false);
  }
}

function setReshapeEditSourcePoints(layerView: MediaLayerView, value: boolean) {
  const interactionOptions = getMediaLayerInteractionOptions(layerView);

  if (!interactionOptions.reshapeOptions) {
    interactionOptions.reshapeOptions = {};
  }

  interactionOptions.reshapeOptions.editSourcePoints = value;
}

function setSaveDialogMode(mode: SaveMode) {
  const isOverwrite = mode === "overwrite";

  saveLoader.label = isOverwrite ? "Overwriting WebMap" : "Saving New WebMap";
  saveLoader.text = isOverwrite ? "Overwriting WebMap" : "Saving New WebMap";
  saveSuccessTitle.textContent = isOverwrite
    ? "The existing WebMap has been overwritten successfully"
    : "A new WebMap has been saved successfully";
}

function setSelectedTool(tool: ToolType) {
  const items =
    editMediaToolSegmentedControl.querySelectorAll<HTMLCalciteSegmentedControlItemElement>(
      "calcite-segmented-control-item",
    );

  items.forEach((item) => {
    item.checked = item.value === tool;
  });

  editMediaToolSegmentedControl.value = tool;
  reshapePointControls.hidden = tool !== "reshape";
}

function setWebMapOperationPending(pending: boolean) {
  isWebMapOperationPending = pending;
  workspaceActions.forEach((action) => {
    action.disabled = pending || (action === showEditMediaAction && !state.selectedMediaLayer);
  });
  addPortalLayerPanel.closable = !pending;
  loadWebMapPanel.closable = !pending;
  layerListElement.inert = pending;
  updateAddPortalLayerControls();
  updateLoadWebMapControls();
  updateSaveWebMapControls();
}

function showAddMediaError(message: string) {
  void setInteractiveLayer(null);
  showPanel(showAddMediaLayerAction, addMediaLayerPanel);
  addMediaErrorMessage.textContent = message;
  addMediaError.open = true;
}

function showPanel(action: HTMLCalciteActionElement, panel: HTMLCalcitePanelElement) {
  if (panel !== addMediaLayerPanel) cancelMediaLoad();
  workspaceActions.forEach((currentAction) => {
    currentAction.active = currentAction === action;
  });

  workspacePanels.forEach((currentPanel) => {
    currentPanel.closed = currentPanel !== panel;
  });

  shellPanelEnd.collapsed = false;
}

function startControlPointsWatcher(layer: MediaLayer) {
  stopControlPointsWatcher();

  controlPointsWatchHandle = reactiveUtils.watch(
    () => {
      const georeference = getControlPointsGeoreference(layer);
      const controlPoints = georeference?.controlPoints;

      if (!controlPoints?.length) {
        return "no-control-points";
      }

      const pointsToken = controlPoints
        .map((controlPoint, index) => {
          const sourcePoint = controlPoint.sourcePoint;
          const mapPoint = controlPoint.mapPoint;
          return [index, sourcePoint?.x, sourcePoint?.y, mapPoint?.x, mapPoint?.y].join(":");
        })
        .join("|");

      return pointsToken;
    },
    () => {
      refreshReshapePointUi(layer);
    },
    {
      initial: true,
    },
  );
}

function stopControlPointsWatcher() {
  controlPointsWatchHandle?.remove();
  controlPointsWatchHandle = null;
}

function syncControlPointSectionExpansion() {
  const isEditingSourcePoints = editSourcePointsSwitch.checked;

  mapPointsSection.expanded = !isEditingSourcePoints;
  sourcePointsSection.expanded = isEditingSourcePoints;
}

async function syncEditControls() {
  if (!state.selectedMediaLayer) {
    resetEditControls();
    return;
  }

  try {
    await applyEditStateToLayer(state.selectedMediaLayer);

    const layerView = await getLayerView(state.selectedMediaLayer);
    const currentTool = layerView.interactionOptions.tool as ToolType | undefined;
    const activeTool = currentTool ?? "transform";

    setSelectedTool(activeTool);

    if (activeTool === "reshape") {
      startControlPointsWatcher(state.selectedMediaLayer);
      refreshReshapePointUi(state.selectedMediaLayer);
      await syncEditSourcePointsSwitch(state.selectedMediaLayer);
    } else {
      stopControlPointsWatcher();
      clearControlPointDisplay();
    }
  } catch (error) {
    console.error("Failed to sync edit controls:", error);
    resetEditControls();
  }
}

async function syncEditSourcePointsSwitch(layer: MediaLayer) {
  const layerView = await getLayerView(layer);
  editSourcePointsSwitch.checked = getReshapeEditSourcePoints(layerView);
  syncControlPointSectionExpansion();
}

function toggleWorkspacePanel(action: HTMLCalciteActionElement, panel: HTMLCalcitePanelElement) {
  if (!panel.closed && action.active) {
    closeWorkspacePanels();
    return;
  }

  showPanel(action, panel);
}

async function undoControlPointEdits() {
  const layer = state.selectedMediaLayer;
  if (!layer || !controlPointUndoStack.length) {
    return;
  }

  const georeference = getControlPointsGeoreference(layer);
  const controlPoints = georeference?.controlPoints;
  if (!controlPoints?.length) {
    resetControlPointHistory();
    return;
  }

  const undoSnapshot = controlPointUndoStack.pop();
  if (!undoSnapshot) {
    return;
  }

  controlPointRedoStack.push(getControlPointsSnapshot(controlPoints));

  isApplyingControlPointHistory = true;

  try {
    applyControlPointsSnapshot(controlPoints, undoSnapshot);
    await refreshInteractiveEditState(layer);
  } finally {
    isApplyingControlPointHistory = false;
  }

  updateControlPointHistoryButtons();
}

function updateAddMediaControls() {
  chooseMediaFileButton.disabled = !!activeMediaLoad;
  mediaUrlInput.disabled = !!activeMediaLoad;
  createMediaLayerButton.disabled = !!activeMediaLoad || !mediaUrlInput.value.trim();
}

function updateAddPortalLayerControls() {
  addPortalLayerButton.disabled =
    isWebMapOperationPending || !layerPortalUrlInput.value.trim() || !layerItemIdInput.value.trim();
  layerItemIdInput.disabled = isWebMapOperationPending;
  layerPortalUrlInput.disabled = isWebMapOperationPending;
}

function updateControlPointDisplay(layer: MediaLayer) {
  const georeference = getControlPointsGeoreference(layer);
  const controlPoints = georeference?.controlPoints;

  if (!controlPoints?.length) {
    clearControlPointDisplay();
    return;
  }

  const sectionTypes: Array<[ControlPointSection, ControlPointType]> = [
    [mapControlPointSection, "map"],
    [sourceControlPointSection, "source"],
  ];

  sectionTypes.forEach(([section, type]) => {
    updateControlPointSection(section, controlPoints, type);
  });
}

function updateControlPointHistoryButtons() {
  redoControlPointEditsButton.disabled = controlPointRedoStack.length === 0;
  undoControlPointEditsButton.disabled = controlPointUndoStack.length === 0;
}

function updateControlPointSection(
  section: ControlPointSection,
  controlPoints: NonNullable<ControlPointsGeoreference["controlPoints"]>,
  type: ControlPointType,
) {
  section.emptyMessage.hidden = true;

  section.rows.forEach((inputRow, index) => {
    const controlPoint = controlPoints.at(index);
    const point = type === "map" ? controlPoint?.mapPoint : controlPoint?.sourcePoint;
    const hasValues = point?.x != null && point?.y != null;

    inputRow.row.hidden = !hasValues;
    inputRow.xInput.value = formatCoordinateValue(point?.x);
    inputRow.yInput.value = formatCoordinateValue(point?.y);
  });
}

function updateLoadWebMapControls() {
  webMapPortalUrlInput.disabled = isWebMapOperationPending;
  webMapItemIdInput.disabled = isWebMapOperationPending;
  loadWebMapButton.disabled =
    isWebMapOperationPending ||
    !webMapPortalUrlInput.value.trim() ||
    !webMapItemIdInput.value.trim();
}

function updateMapPointFromRow(
  controlPoint: NonNullable<ControlPointsGeoreference["controlPoints"]>[number],
  row: ControlPointInputRow,
) {
  const mapPoint = controlPoint.mapPoint;
  if (!mapPoint) {
    return;
  }

  mapPoint.x = getNextCoordinateValue(mapPoint.x, row.xInput.value);
  mapPoint.y = getNextCoordinateValue(mapPoint.y, row.yInput.value);
}

function updateSaveWebMapControls() {
  const item = webMap.portalItem;
  const requiredPortalUrl = getRequiredSavePortalUrl();
  const title = webMapTitleInput.value.trim();

  if (requiredPortalUrl) savePortalUrlInput.value = requiredPortalUrl;
  saveNewWebMapButton.disabled = isWebMapOperationPending;
  saveNewWebMapButton.hidden = !item?.id || !title || title === item.title?.trim();
  savePortalControls.hidden = !!item?.id && saveNewWebMapButton.hidden;
  savePortalUrlInput.disabled = isWebMapOperationPending || savePortalControls.hidden;
  savePortalUrlInput.readOnly = requiredPortalUrl !== null;
  saveWebMapButton.disabled = isWebMapOperationPending;
  saveWebMapButton.textContent = item?.id ? "Overwrite WebMap" : "Save New WebMap";
  webMapTitleInput.disabled = isWebMapOperationPending;
}

function updateSourcePointFromRow(
  controlPoint: NonNullable<ControlPointsGeoreference["controlPoints"]>[number],
  row: ControlPointInputRow,
) {
  const sourcePoint = controlPoint.sourcePoint;
  if (!sourcePoint) {
    return;
  }

  const nextSourcePoint = {
    x: getNextCoordinateValue(sourcePoint.x, row.xInput.value),
    y: getNextCoordinateValue(sourcePoint.y, row.yInput.value),
  };

  if (nextSourcePoint.x !== sourcePoint.x || nextSourcePoint.y !== sourcePoint.y) {
    controlPoint.sourcePoint = nextSourcePoint;
  }
}

async function zoomToLayer(layer: NonNullable<Item["layer"]>) {
  try {
    async function getExtents(target: NonNullable<Item["layer"]>): Promise<Extent[]> {
      if (target.type === "subtype-sublayer") {
        const parent = (target as SubtypeSublayer).parent;
        if (!parent) return [];
        return getExtents(parent);
      }
      await target.load();
      if (target.type === "group") {
        const extents = await Promise.all((target as GroupLayer).layers.map(getExtents).toArray());
        return extents.flat();
      }
      return target.fullExtent ? [target.fullExtent] : [];
    }

    const extents = await getExtents(layer);
    if (!extents.length) {
      throw new Error("Layer has no extent to zoom to.");
    }
    await mapElement.view.goTo(extents.map((extent) => extent.expand(EXTENT_EXPAND_FACTOR)));
  } catch (error) {
    console.error("Failed to zoom to layer:", layer.title, error);
  }
}
