import type { WorkTypeSlug } from "./types";

export type WorksFilter = "all" | "commercial" | "feature-films";

export const filterPath: Record<WorksFilter, string> = {
  all: "/works/",
  commercial: "/commercials/",
  "feature-films": "/feature-films/",
};

export const filterLabel: Record<WorksFilter, string> = {
  all: "All",
  commercial: "Commercials",
  "feature-films": "Feature films & series",
};

/** Where CLOSE goes from a work page when we don't know which list the viewer came from. */
export const listPathForType: Record<WorkTypeSlug, string> = {
  commercial: "/commercials/",
  "feature-films": "/feature-films/",
  animation: "/works/",
};

export const moreLabel: Record<WorkTypeSlug, string> = {
  commercial: "More commercials",
  "feature-films": "More feature films & series",
  animation: "More works",
};
