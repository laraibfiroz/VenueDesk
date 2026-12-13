import React, { createContext, useContext, useEffect, useState } from 'react';
import { getConfig } from '../api/config.js';

const ConfigContext = createContext(null);

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(null);
  useEffect(() => {
    let active = true;
    getConfig().then((value) => { if (active) setConfig(value); }).catch(() => {});
    return () => { active = false; };
  }, []);
  return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  return useContext(ConfigContext);
}
