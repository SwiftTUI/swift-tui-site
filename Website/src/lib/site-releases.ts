import releases from "../../../docs/releases.yml?raw";
import { frameworkVersionFromManifest } from "./release-selection";

export const frameworkVersion = frameworkVersionFromManifest(releases);
