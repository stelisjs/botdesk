/** What Botdesk's window gives the page (desktop/src/webview.rs); a browser has none of it. */
export interface Desktop {
  pickFolder(defaultPath?: string): Promise<string | undefined>;
}

export const desktop = (): Desktop | undefined =>
  (window as Window & { botdesk?: Desktop }).botdesk;
