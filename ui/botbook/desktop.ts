/** What Electron's preload gives the page; a browser has none of it. */
export interface Desktop {
  pickFolder(defaultPath?: string): Promise<string | undefined>;
  /** Selects the file in Finder. It never opens the file. */
  showInFolder(path: string): Promise<void>;
}

export const desktop = (): Desktop | undefined =>
  (window as Window & { botbook?: Desktop }).botbook;
