export interface Desktop {
  pickFolder(defaultPath?: string): Promise<string | undefined>;
}

export const desktop = (): Desktop | undefined =>
  (window as Window & { botbook?: Desktop }).botbook;
