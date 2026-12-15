import type {
  CapabilityRequirement,
  FeatureAvailability,
  FeatureFallback,
  PrincipalCapabilityState,
} from "./capabilities";
import { featureAvailability } from "./capabilities";

export type ConsoleNavGroup =
  | "environment"
  | "data"
  | "intelligence"
  | "administration"
  | "operations";

export type ConsoleFeature = {
  id: string;
  label: string;
  route: string;
  navGroup: ConsoleNavGroup;
  requirements: CapabilityRequirement[];
  fallback?: FeatureFallback;
  description?: string;
  order?: number;
};

export type FeatureWithAvailability = ConsoleFeature & {
  availability: FeatureAvailability;
};

export const currentConsoleFeatures: ConsoleFeature[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    route: "/dashboard",
    navGroup: "environment",
    requirements: [],
    description: "Capability-filtered console landing page.",
    order: 10,
  },
  {
    id: "activity",
    label: "Activity",
    route: "/activity",
    navGroup: "environment",
    requirements: [{ capability: "audit.read" }],
    fallback: "hide",
    description: "Durable operator activity history.",
    order: 20,
  },
  {
    id: "principals",
    label: "Principals",
    route: "/principals",
    navGroup: "administration",
    requirements: [{ capability: "identity.principal.read" }],
    fallback: "hide",
    description: "Principal inventory and lifecycle administration.",
    order: 20,
  },
  {
    id: "spaces",
    label: "Spaces",
    route: "/spaces",
    navGroup: "data",
    requirements: [{ capability: "space.read" }],
    fallback: "readonly",
    description: "Accessible mycel spaces and space detail entry point.",
    order: 10,
  },
  {
    id: "usage",
    label: "Usage",
    route: "/usage",
    navGroup: "operations",
    requirements: [{ capability: "usage.read" }],
    fallback: "hide",
    description: "Read-only space and domain usage accounting snapshots.",
    order: 10,
  },
  {
    id: "backups",
    label: "Backups",
    route: "/backups",
    navGroup: "operations",
    requirements: [{ capability: "backup.read" }],
    fallback: "hide",
    description: "Backup status, policy, and operator actions.",
    order: 30,
  },
  {
    id: "cluster",
    label: "Cluster",
    route: "/cluster",
    navGroup: "operations",
    requirements: [{ capability: "cluster.read" }],
    fallback: "hide",
    description: "Cluster, raft, and consistency diagnostics.",
    order: 20,
  },
  {
    id: "models",
    label: "Models",
    route: "/intelligence/models",
    navGroup: "intelligence",
    requirements: [{ capability: "inference.catalog.read" }],
    fallback: "hide",
    description: "Model endpoints, models, and package import history.",
    order: 10,
  },
  {
    id: "model-access",
    label: "Access",
    route: "/intelligence/access",
    navGroup: "intelligence",
    requirements: [
      { capability: "inference.catalog.read" },
      { capability: "inference.profile.read" },
    ],
    fallback: "hide",
    description:
      "Provider credentials, credential grants, inference policies, and profiles.",
    order: 15,
  },
  {
    id: "indexes",
    label: "Indexes",
    route: "/intelligence/indexes",
    navGroup: "intelligence",
    requirements: [{ capability: "index.read" }],
    fallback: "readonly",
    description:
      "Logical index versions, local generations, and exact-retrieval maintenance.",
    order: 16,
  },
  {
    id: "vector-stores",
    label: "Embedding sets",
    route: "/intelligence/vector-stores",
    navGroup: "intelligence",
    requirements: [{ capability: "embedding.set.read" }],
    fallback: "hide",
    description:
      "Authoritative embedding-set lifecycle and transitional vector-store diagnostics.",
    order: 17,
  },
  {
    id: "automations",
    label: "Automations",
    route: "/intelligence/automations",
    navGroup: "intelligence",
    requirements: [
      { capability: "automation.read" },
      { capability: "space.read" },
      { capability: "domain.read" },
    ],
    fallback: "hide",
    description:
      "Graph automation inventory, run diagnostics, management, and token usage.",
    order: 20,
  },
  {
    id: "exact-retrieval",
    label: "Retrieval",
    route: "/retrieval",
    navGroup: "data",
    requirements: [{ capability: "retrieval.execute" }],
    fallback: "hide",
    description:
      "Typed vector, natural-language vector, and exact lexical retrieval with explicit coverage evidence.",
    order: 21,
  },
  {
    id: "profile-retrieval",
    label: "Profile Retrieval",
    route: "/retrieval/profiles",
    navGroup: "data",
    requirements: [{ capability: "search.profile.execute" }],
    fallback: "hide",
    description:
      "Execute and explain immutable Search Profile versions with bounded typed parameters.",
    order: 22,
  },
  {
    id: "search-profiles",
    label: "Search Profiles",
    route: "/intelligence/search-profiles",
    navGroup: "intelligence",
    requirements: [{ capability: "search.profile.read" }],
    fallback: "hide",
    description:
      "Immutable Search Profile roots, versions, dependencies, validation, and activation lifecycle.",
    order: 23,
  },
  {
    id: "retrieval-storage",
    label: "Retrieval Storage",
    route: "/intelligence/retrieval-storage",
    navGroup: "intelligence",
    requirements: [{ capability: "retrieval.storage.inspect" }],
    fallback: "hide",
    description:
      "Redacted retrieval-storage inspection, guarded plans, and capability-gated operations.",
    order: 24,
  },
  {
    id: "semantic",
    label: "Semantic Rules",
    route: "/intelligence/semantic-rules",
    navGroup: "intelligence",
    requirements: [
      { capability: "semantic.search" },
      { capability: "space.read" },
      { capability: "domain.read" },
    ],
    fallback: "hide",
    description:
      "Semantic generation rules, index health, maintenance, and token usage.",
    order: 30,
  },
];

export function featuresWithAvailability(
  features: ConsoleFeature[],
  state: PrincipalCapabilityState,
): FeatureWithAvailability[] {
  return features.map((feature) => ({
    ...feature,
    availability: featureAvailability(
      state,
      feature.requirements,
      feature.fallback,
    ),
  }));
}

export function visibleFeatures(
  features: ConsoleFeature[],
  state: PrincipalCapabilityState,
): FeatureWithAvailability[] {
  return featuresWithAvailability(features, state).filter(
    (feature) => feature.availability !== "hidden",
  );
}
