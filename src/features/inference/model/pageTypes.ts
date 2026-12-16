export type ModelCatalogTab =
  | "generative"
  | "embedding"
  | "other"
  | "endpoints"
  | "packages";

export type ModelCatalogKind = "generative" | "embedding" | "other";

export function modelCatalogKind(kind: string): ModelCatalogKind {
  const normalized = kind.trim().toLowerCase();
  if (
    normalized === "generative" ||
    normalized === "model_kind_generative"
  ) {
    return "generative";
  }
  if (
    normalized === "embedding" ||
    normalized === "model_kind_embedding"
  ) {
    return "embedding";
  }
  return "other";
}

export function modelCatalogTab(value: string | null): ModelCatalogTab {
  if (
    value === "generative" ||
    value === "embedding" ||
    value === "other" ||
    value === "endpoints" ||
    value === "packages"
  ) {
    return value;
  }
  return "generative";
}

export function isModelCatalogKind(
  tab: ModelCatalogTab,
): tab is ModelCatalogKind {
  return tab === "generative" || tab === "embedding" || tab === "other";
}
