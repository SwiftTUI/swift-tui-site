// The site owns links between independently versioned DocC archives.
import { join } from "node:path";
import {
  animationGuides,
  doccGuideIndex,
  libraryArchives,
} from "../src/lib/guides";

function pageData(href: string) {
  const path = href
    .replace(/\/$/, "")
    .replace("/documentation", "/data/documentation");
  return Bun.file(join(import.meta.dir, "../dist", path + ".json"));
}

async function addRelatedLinks(
  page: string,
  title: string,
  links: ReadonlyArray<readonly [string, string]>,
) {
  const file = pageData(page);
  const article = await file.json();
  article.references ??= {};
  for (const [label, href] of links) {
    if (!(await pageData(href).exists()))
      throw new Error(`Missing DocC page for ${href}`);
    article.references[href] = {
      type: "link",
      identifier: href,
      url: href,
      title: label,
      titleInlineContent: [{ type: "text", text: label }],
    };
  }

  const anchor = title.replaceAll(" ", "-");
  const sections = article.seeAlsoSections ?? [];
  article.seeAlsoSections = [
    { title, anchor, identifiers: links.map(([, href]) => href) },
    ...sections.filter(
      (section: { anchor?: string }) => section.anchor !== anchor,
    ),
  ];
  await Bun.write(file, JSON.stringify(article));
}

await addRelatedLinks(
  "/docs/documentation/",
  "Library catalogs",
  libraryArchives,
);
await addRelatedLinks(
  doccGuideIndex,
  "Effects and transitions",
  animationGuides,
);
