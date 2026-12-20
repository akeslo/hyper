import type {Server} from '../app/rpc';

declare global {
  namespace Electron {
    interface App {
      config: typeof import('../app/config');
      plugins: typeof import('../app/plugins');
      getWindows: () => Set<BrowserWindow>;
      getLastFocusedWindow: () => BrowserWindow | null;
      windowCallback?: (win: BrowserWindow) => void;
      createWindow: (
        fn?: (win: BrowserWindow) => void,
        options?: {size?: [number, number]; position?: [number, number]},
        profileName?: string
      ) => BrowserWindow;
      setVersion: (version: string) => void;
    }

    // type Server = import('./rpc').Server;
    interface BrowserWindow {
      uid: string;
      sessions: Map<any, any>;
      focusTime: number;
      clean: () => void;
      rpc: Server;
      profileName: string;
      // For the active tab or pane at those levels
      applyTheme: (level: import('./config').ThemeLevel, change: import('./config').ThemeChange) => void;
      pickThemeColor: (level: import('./config').ThemeLevel, kind: 'background' | 'text', uids?: string[]) => void;
      refreshThemes: () => void;
      toggleSidebar: () => void;
    }
  }
}
