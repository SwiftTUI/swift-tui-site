import releases from "../../../docs/releases.yml?raw";
import {
  counterDemoRefFromManifest,
  frameworkVersionFromManifest,
} from "./release-selection";

export const frameworkVersion = frameworkVersionFromManifest(releases);
export const counterDemoRef = counterDemoRefFromManifest(releases);
