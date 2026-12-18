// The hosted catalogs come from docs/docc-repos.yml.
const core = "/docs/documentation";
const charts = "/docs/charts/documentation/swifttuicharts";
const effects = "/docs/effects/documentation/swifttuieffects";
const transitions = "/docs/transitions/documentation/swifttuitransitions";

export const libraryArchives = [
  ["SwiftTUI Core (alpha)", "/docs/core/documentation/"],
  ["SwiftTUI Charts", charts],
  ["SwiftTUI Effects", effects],
  ["SwiftTUI Transitions", transitions],
  ["SwiftTUI Terminal View", "/docs/terminal-view/documentation/"],
] as const;

export const apiArchives = [
  ["SwiftTUI", `${core}/`],
  ...libraryArchives,
] as const;
