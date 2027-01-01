import type React from 'react';
import { createContext, useContext } from 'react';
import type { OverlayBrandTokens, ProjectConfig } from '../contracts/projectConfig';
import { createNeutralOverlayTokens, createNeutralProjectConfig } from './projectConfig';

const NEUTRAL_DEFAULT_OVERLAY = createNeutralOverlayTokens();

/**
 * Holds an explicit `ProjectConfig` when wrapped by `<ProjectProvider>`.
 * Remains `null` outside `<ProjectProvider>` so legacy standalone components can detect
 * whether a V6 project context was supplied.
 */
export const ProjectConfigContext = createContext<Readonly<ProjectConfig> | null>(null);

export const ProjectProvider: React.FC<{
  config: ProjectConfig;
  children: React.ReactNode;
}> = ({ config, children }) => {
  return <ProjectConfigContext.Provider value={config}>{children}</ProjectConfigContext.Provider>;
};

export function useOptionalProjectConfig(): Readonly<ProjectConfig> | null {
  return useContext(ProjectConfigContext);
}

export function useProjectConfig(): Readonly<ProjectConfig> {
  return useContext(ProjectConfigContext) ?? createNeutralProjectConfig();
}

export function useOverlayBrandTokens(): OverlayBrandTokens {
  const ctx = useContext(ProjectConfigContext);
  return ctx ? ctx.overlayTokens : NEUTRAL_DEFAULT_OVERLAY;
}
