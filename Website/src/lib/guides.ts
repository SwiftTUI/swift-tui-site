// The hosted articles come from the archives in docs/docc-repos.yml.
const core = "/docs/documentation";
const views = `${core}/swifttuiviews`;
const runtime = `${core}/swifttuiruntime`;
const charts = "/docs/charts/documentation/swifttuicharts";
const effects = "/docs/effects/documentation/swifttuieffects";
const transitions = "/docs/transitions/documentation/swifttuitransitions";
const terminalView = "/docs/terminal-view/documentation/swifttuiterminalview";

interface GuideTopic {
  id: string;
  title: string;
  description: string;
  guides: [title: string, href: `/docs/${string}`][];
}

export const animationGuides: GuideTopic["guides"] = [
  ["Add effects to a view", `${effects}/getting-started`],
  ["Animate a view with a transition", `${transitions}/getting-started`],
];

export const guideTopics: GuideTopic[] = [
  {
    id: "getting-started",
    title: "Getting started",
    description:
      "Choose a package, write a view, and run your first terminal app.",
    guides: [
      ["About SwiftTUI", `${runtime}/vision`],
      [
        "Choosing Modules and Platforms",
        `${core}/swifttui/choosing-modules-and-platforms`,
      ],
      ["Authoring Views", `${views}/authoring-views`],
      ["Running Apps", `${runtime}/running-apps`],
      ["Coming from SwiftUI", `${views}/coming-from-swiftui`],
      ["Where SwiftTUI Differs from SwiftUI", `${views}/divergences-and-gaps`],
    ],
  },
  {
    id: "state-and-navigation",
    title: "State and navigation",
    description:
      "Follow a value through the view tree, across tabs, and into a presented screen.",
    guides: [
      ["State, Environment, and Focus", `${views}/state-environment-and-focus`],
      ["Navigation and Tabs", `${views}/navigation-and-tabs`],
      ["State Keying", `${views}/state-keying`],
      ["Dormant Tab State", `${views}/dormant-tab-state`],
      ["Custom Dynamic Properties", `${views}/custom-dynamic-properties`],
      ["Dismissal Is Data", `${views}/dismissal-is-data`],
    ],
  },
  {
    id: "controls-and-input",
    title: "Controls and input",
    description:
      "Let people select rows, move focus, and operate controls with a keyboard or screen reader.",
    guides: [
      ["Forms and Controls", `${views}/forms-and-controls`],
      ["Lists and Tables", `${views}/collections`],
      ["Commands and Key Input", `${views}/commands-and-key-input`],
      ["Understanding Focus", `${views}/focus`],
      ["Scrolling", `${views}/scrolling`],
      ["Accessibility", `${views}/accessibility`],
      ["Terminal Reader", `${runtime}/terminal-reader`],
    ],
  },
  {
    id: "layout-and-drawing",
    title: "Layout and drawing",
    description:
      "Measure views, map pointer coordinates, and draw shapes on a grid of terminal cells.",
    guides: [
      ["Geometry and Preferences", `${views}/geometry-and-preferences`],
      ["Pointer and Canvas Coordinates", `${views}/pointer-and-canvas`],
      ["Shapes", `${views}/shapes`],
      ["Aspect-Correct Shapes in Terminals", `${views}/aspectcorrectshapes`],
      ["Transforming a View’s Painted Cells", `${views}/cell-effects`],
    ],
  },
  {
    id: "styles-and-animation",
    title: "Styles and animation",
    description:
      "Give controls a shared appearance and bring changes on screen to life.",
    guides: [
      ["The Style System", `${views}/style-system`],
      ["Styling and Theming", `${views}/styling-and-theming`],
      ["Authoring Styles", `${views}/authoring-styles`],
      ["Testing Styles", `${views}/testing-styles`],
      ["Animating Views", `${views}/animating-views`],
      ...animationGuides,
      [
        "Loading and Playing Animated GIFs",
        `${core}/swifttuianimatedimage#Loading-and-playing-a-GIF`,
      ],
    ],
  },
  {
    id: "charts-and-dashboards",
    title: "Charts and dashboards",
    description:
      "Add your first chart and choose displays for comparisons, thresholds, and trends.",
    guides: [
      ["Getting Started with SwiftTUI Charts", `${charts}/getting-started`],
      ["Building Dashboards", `${charts}/building-dashboards`],
    ],
  },
  {
    id: "terminal-integration",
    title: "Terminal integration",
    description:
      "Run a child process in a pane, route commands, or hand the terminal back to the shell.",
    guides: [
      [
        "Command-Line Options and Subcommands",
        `${core}/swifttuiarguments#Overview`,
      ],
      ["Terminal Handoffs", `${runtime}/terminal-handoffs`],
      ["Terminal Program Embedding Overview", `${runtime}/terminalembedding`],
      ["Getting Started with Terminal View", `${terminalView}/getting-started`],
      ["Embedding a Terminal Session", `${terminalView}/terminalembedding`],
    ],
  },
  {
    id: "hosts-and-platforms",
    title: "Hosts and platforms",
    description:
      "Take the same view tree to a browser, a native SwiftUI window, or an Android app.",
    guides: [
      ["Hosts and Platforms", `${runtime}/hosts-and-platforms`],
      ["Runner and Host Integration", `${runtime}/host-integration`],
      ["Adapting an Interface to Its Host", `${views}/adapting-to-hosts`],
      ["Browser Companion", `${core}/swifttuiwebhostcli/browser-companion`],
      [
        "Deploying to the Browser",
        `${core}/swifttuiwasi/deploying-to-the-browser`,
      ],
      ["Hosting on Android", `${core}/swifttuiandroidhost/hosting-on-android`],
    ],
  },
  {
    id: "testing-and-delivery",
    title: "Testing and delivery",
    description:
      "Test rendered frames, diagnose a slow frame, and ship a release build.",
    guides: [
      ["Testing Your App", `${core}/swifttui/testing-your-app`],
      ["Compiled Hot Reload", `${runtime}/compiled-hot-reload`],
      ["Logging and Diagnostics", `${runtime}/logging-and-diagnostics`],
      ["Environment Variables", `${runtime}/environment-variables`],
      ["Performance for App Authors", `${runtime}/performance-for-app-authors`],
      ["Profiling an App", `${core}/swifttuiprofiling#Activating`],
      ["Distributing Your App", `${core}/swifttui/distributing-your-app`],
    ],
  },
  {
    id: "runtime-internals",
    title: "Runtime internals",
    description:
      "Trace a state change through the dependency graph to the cells the host presents.",
    guides: [
      ["Architecture", `${runtime}/architecture`],
      ["Runtime Behavior", `${runtime}/runtime`],
      ["Runtime Render Pipeline", `${runtime}/runtime-render-pipeline`],
    ],
  },
];

export const doccGuideIndex = `${core}/swifttui/guides`;
export const libraryArchives = [
  ["SwiftTUI Charts", charts],
  ["SwiftTUI Effects", effects],
  ["SwiftTUI Transitions", transitions],
  ["SwiftTUI Terminal View", "/docs/terminal-view/documentation/"],
] as const;

export const apiArchives = [
  ["SwiftTUI", `${core}/`],
  ...libraryArchives,
] as const;
