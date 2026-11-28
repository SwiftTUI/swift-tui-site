// The Shiki theme for every highlighted block: the home page snippets and the
// fenced code in Markdown posts. Each colour is a token from tokens.css.
export const codeTheme = {
  name: "swift-tui",
  type: "light" as const,
  colors: {
    "editor.foreground": "var(--site-ink)",
    "editor.background": "var(--code-paper)",
  },
  tokenColors: [
    {
      scope: ["keyword", "storage"],
      settings: { foreground: "var(--code-keyword)" },
    },
    {
      scope: [
        "entity.name.type",
        "meta.type-name",
        "storage.modifier.attribute",
      ],
      settings: { foreground: "var(--code-type)" },
    },
    { scope: "support.function", settings: { foreground: "var(--code-call)" } },
    {
      scope: ["constant", "support.constant", "variable.other.swift"],
      settings: { foreground: "var(--code-value)" },
    },
    { scope: "string", settings: { foreground: "var(--code-string)" } },
    {
      scope: [
        "keyword.operator.custom",
        "meta.embedded.line.swift",
        "string.unquoted.argument.shell",
      ],
      settings: { foreground: "var(--site-ink)" },
    },
    {
      scope: "comment",
      settings: { foreground: "var(--site-muted)", fontStyle: "italic" },
    },
    {
      scope: ["entity.name.command.shell", "support.function.builtin.shell"],
      settings: { foreground: "var(--code-call)", fontStyle: "bold" },
    },
    {
      scope: "constant.other.option",
      settings: { foreground: "var(--code-value)" },
    },
  ],
};
