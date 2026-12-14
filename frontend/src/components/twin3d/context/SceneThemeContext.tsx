import React, { createContext, useContext } from 'react';
import { RenderMode } from '../types/blueprint';

interface SceneThemeContextValue {
  renderMode: RenderMode;
  showLabels: boolean;
}

const SceneThemeContext = createContext<SceneThemeContextValue>({
  renderMode: 'realistic',
  showLabels: true,
});

export const SceneThemeProvider: React.FC<{
  renderMode: RenderMode;
  showLabels: boolean;
  children: React.ReactNode;
}> = ({ renderMode, showLabels, children }) => (
  <SceneThemeContext.Provider value={{ renderMode, showLabels }}>
    {children}
  </SceneThemeContext.Provider>
);

export const useSceneTheme = () => useContext(SceneThemeContext);
