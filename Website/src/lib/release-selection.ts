import { parse } from "yaml";

export function frameworkVersionFromManifest(text: string): string {
  const manifest = parse(text, { uniqueKeys: true });
  const version: unknown = manifest?.current?.swiftTUI;
  if (
    typeof version !== "string" ||
    !/^0\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)
  ) {
    throw new Error(
      "docs/releases.yml must select a stable pre-1.0 current.swiftTUI version",
    );
  }
  return version;
}

/** The counter source links and clone command follow the embedded demo. */
export function counterDemoRefFromManifest(text: string): string {
  const ref: unknown = parse(text, { uniqueKeys: true })?.current
    ?.counterDemoRef;
  if (typeof ref !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._/+-]*$/.test(ref)) {
    throw new Error(
      "docs/releases.yml must select a valid current.counterDemoRef",
    );
  }
  return ref;
}
