import type * as fmt from "../../transformers/views/project.ts";
import type { ProjectView } from "../../custom-ts-backend/endpoints/platform.ts";

export const phases = (d: ProjectView) => d.phases;

export const phaseKey = (p: fmt.Phase) => p.key;

export const phaseName = (p: fmt.Phase) => p.name;
