import {existsSync} from 'fs';
import {isAbsolute, normalize, sep} from 'path';
import {URL, fileURLToPath} from 'url';

import {app, BrowserWindow, shell, Menu} from 'electron';
import type {BrowserWindowConstructorOptions, MenuItemConstructorOptions} from 'electron';

import {enable as remoteEnable} from '@electron/remote/main';
import isDev from 'electron-is-dev';
import {getWorkingDirectoryFromPID} from 'native-process-working-directory';
import electronDragClick from 'quine-electron-drag-click';
import {v4 as uuidv4} from 'uuid';

import type {sessionExtraOptions, Session as SessionInfo} from '../../typings/common';
import type {configOptions} from '../../typings/config';
import {execCommand} from '../commands';
import {getDefaultProfile} from '../config';
import {icon, homeDirectory} from '../config/paths';
import {getGlobalTheme, getSidebar, setGlobalTheme, setSidebar} from '../config/windows';
import {themeItems} from '../menus/menus/theme';
import fetchNotifications from '../notifications';
import notify from '../notify';
import {decorateSessionOptions, decorateSessionClass} from '../plugins';
import createRPC from '../rpc';
import Session from '../session';
import updater from '../updater';
import CrashGuard from '../utils/crash-guard';
import {setRendererType, unsetRendererType} from '../utils/renderer-utils';
import {applyThemeChange, themeBackground, WindowThemes} from '../utils/themes';
import type {ThemeChange, ThemeLevel} from '../utils/themes';
import toElectronBackgroundColor from '../utils/to-electron-background-color';
import {applyBackgroundOverride} from '../utils/window-background';

import contextMenuTemplate from './contextmenu';

if (process.platform === 'darwin') {
  electronDragClick();
}

export function newWindow(
  options_: BrowserWindowConstructorOptions,
  cfg: configOptions,
  fn?: (win: BrowserWindow) => void,
  profileName: string = getDefaultProfile()
): BrowserWindow {
  const classOpts = Object.assign({uid: uuidv4()});
  app.plugins.decorateWindowClass(classOpts);

  const winOpts: BrowserWindowConstructorOptions = {
    minWidth: 370,
    minHeight: 190,
    backgroundColor: toElectronBackgroundColor(cfg.backgroundColor || '#000'),
    titleBarStyle: 'hiddenInset',
    title: 'Hyper.app',
    // we want to go frameless on Windows and Linux
    frame: process.platform === 'darwin',
    transparent: process.platform === 'darwin',
    icon,
    show: Boolean(process.env.HYPER_DEBUG || process.env.HYPERTERM_DEBUG || isDev),
    acceptFirstMouse: true,
    webPreferences: {
      nodeIntegration: true,
      navigateOnDragDrop: true,
      contextIsolation: false
    },
    ...options_
  };
  const window = new BrowserWindow(app.plugins.getDecoratedBrowserOptions(winOpts));

  window.profileName = profileName;

  // Enable remote module on this window
  remoteEnable(window.webContents);

  window.uid = classOpts.uid;

  app.plugins.onWindowClass(window);
  window.uid = classOpts.uid;

  const rpc = createRPC(window);
  const sessions = new Map<string, Session>();

  // Sessions live in this process, so they outlive a renderer that crashes.
  // These reconnect them to the renderer that replaces it.
  const sessionInfos = new Map<string, SessionInfo>();
  const sessionsToRestore = new Set<string>();
  const crashGuard = new CrashGuard();
  let rendererCrashed = false;

  // Kept here and not in the renderer, so that they outlive a reload or a crash
  let sidebar = getSidebar();
  const themes = new WindowThemes();
  const globalTheme = () => getGlobalTheme() ?? app.plugins.getDecoratedConfig(profileName).theme ?? undefined;

  const updateAppearance = () => {
    const cfg_ = app.plugins.getDecoratedConfig(profileName);
    const override = themeBackground(themes.window ?? globalTheme(), cfg_.themes);
    const backgroundColor = applyBackgroundOverride(cfg_.backgroundColor || '#000', override);
    window.setBackgroundColor(toElectronBackgroundColor(backgroundColor));
    rpc.emit('window appearance', {backgroundColor: override ? backgroundColor : null, sidebar});
  };

  const emitThemes = () => {
    rpc.emit('themes', themes.toJSON(globalTheme()));
  };
  window.refreshThemes = () => {
    updateAppearance();
    emitThemes();
  };

  window.toggleSidebar = () => {
    sidebar = !sidebar;
    setSidebar(sidebar);
    updateAppearance();
  };

  // Theme changes. Tabs and panes are given by their sessions; without them,
  // the renderer is asked for those of the active tab or pane.
  const setTheme = (level: ThemeLevel, uids: string[], change: ThemeChange) => {
    if (level === 'global') {
      const configTheme = app.plugins.getDecoratedConfig(profileName).theme;
      setGlobalTheme(applyThemeChange(getGlobalTheme(), configTheme, change));
      BrowserWindow.getAllWindows().forEach((win) => win.refreshThemes?.());
      return;
    }
    themes.set(
      level,
      uids,
      applyThemeChange(themes.get(level, uids), themes.inherited(level, uids, globalTheme()), change)
    );
    window.refreshThemes();
  };
  window.applyTheme = (level, change) => {
    if (level === 'tab' || level === 'pane') {
      rpc.emit('apply theme', {level, change});
    } else {
      setTheme(level, [], change);
    }
  };
  window.pickThemeColor = (level, kind, uids) => {
    // Chromium only opens a color picker on a user gesture, which a menu click
    // is not to the renderer. The second argument makes it count as one.
    void window.webContents.executeJavaScript(
      `window.pickThemeColor(${JSON.stringify({level, kind, uids: uids ?? null})})`,
      true
    );
  };
  rpc.on('set theme', ({level, uids, change}) => {
    setTheme(level, uids, change);
  });

  // The menu of a tab (in the sidebar or the tab bar), with one submenu per
  // pane when it has splits
  const levelItems = (level: 'tab' | 'pane', uids: string[]) =>
    themeItems({
      level,
      current: {ref: themes.get(level, uids)},
      choose: (change) => setTheme(level, uids, change),
      custom: (kind) => window.pickThemeColor(level, kind, uids)
    });
  rpc.on('tab menu', ({uids, panes}) => {
    const template: MenuItemConstructorOptions[] = [{label: 'Tab Theme', enabled: false}, ...levelItems('tab', uids)];
    if (panes.length > 1) {
      template.push(
        {type: 'separator'},
        {label: 'Panes', enabled: false},
        ...panes.map(
          ({uid, title}): MenuItemConstructorOptions => ({
            label: title || 'Shell',
            submenu: [
              {label: 'Focus', click: () => rpc.emit('focus pane', {uid})},
              {type: 'separator'},
              ...levelItems('pane', [uid])
            ]
          })
        )
      );
    }
    Menu.buildFromTemplate(template).popup({window});
  });
  rpc.on('pane menu', ({uid, title}) => {
    Menu.buildFromTemplate([
      {label: `Pane Theme: ${title || 'Shell'}`, enabled: false},
      ...levelItems('pane', [uid])
    ]).popup({window});
  });

  // config changes
  const cfgUnsubscribe = app.config.subscribe(() => {
    const cfg_ = app.plugins.getDecoratedConfig(profileName);

    // notify renderer
    window.webContents.send('config change');

    // notify user that shell changes require new sessions
    if (cfg_.shell !== cfg.shell || JSON.stringify(cfg_.shellArgs) !== JSON.stringify(cfg.shellArgs)) {
      notify('Shell configuration changed!', 'Open a new tab or window to start using the new shell');
    }

    // update background color and themes if necessary
    window.refreshThemes();

    cfg = cfg_;
  });

  rpc.on('init', () => {
    console.log('[window] received init from renderer');

    // Before any session is added, so that terminals start at the right size
    window.refreshThemes();

    if (rendererCrashed) {
      rendererCrashed = false;
      if (sessionInfos.size) {
        restoreSessions();
        return;
      }
    }

    window.show();

    // If no callback is passed to createWindow,
    // a new session will be created by default.
    if (!fn) {
      fn = (win: BrowserWindow) => {
        console.log('[window] emitting termgroup add req');
        win.rpc.emit('termgroup add req', {});
      };
    }

    // app.windowCallback is the createWindow callback
    // that can be set before the 'ready' app event
    // and createWindow definition. It's executed in place of
    // the callback passed as parameter, and deleted right after.
    (app.windowCallback || fn)(window);
    app.windowCallback = undefined;
    fetchNotifications(window);
    // auto updates
    if (!isDev) {
      updater(window);
    } else {
      console.log('ignoring auto updates during dev');
    }
  });

  function restoreSessions() {
    console.log('[window] restoring sessions:', sessionInfos.size);
    const added = new Set<string>();
    sessionInfos.forEach((info) => {
      // A pane whose neighbor is gone becomes a tab
      const isPane = Boolean(info.splitDirection && info.activeUid && added.has(info.activeUid));
      rpc.emit('session add', isPane ? info : {...info, splitDirection: undefined, activeUid: undefined});
      added.add(info.uid);
    });
  }

  function createSession(extraOptions: sessionExtraOptions = {}) {
    const uid = uuidv4();
    const extraOptionsFiltered: sessionExtraOptions = {};
    Object.keys(extraOptions).forEach((key) => {
      if (extraOptions[key] !== undefined) extraOptionsFiltered[key] = extraOptions[key];
    });

    const profile = extraOptionsFiltered.profile || profileName;
    const activeSession = extraOptionsFiltered.activeUid ? sessions.get(extraOptionsFiltered.activeUid) : undefined;
    let cwd = '';
    if (cfg.preserveCWD !== false && activeSession?.profile === profile) {
      const activePID = activeSession.pty?.pid;
      if (activePID !== undefined) {
        try {
          cwd = getWorkingDirectoryFromPID(activePID) || '';
        } catch (error) {
          console.error(error);
        }
      }
      cwd = cwd && isAbsolute(cwd) && existsSync(cwd) ? cwd : '';
    }

    const profileCfg = app.plugins.getDecoratedConfig(profile);

    // set working directory
    let argPath = process.argv[1];
    if (argPath && process.platform === 'win32') {
      if (/[a-zA-Z]:"/.test(argPath)) {
        argPath = argPath.replace('"', sep);
      }
      argPath = normalize(argPath + sep);
    }
    let workingDirectory = homeDirectory;
    if (argPath && isAbsolute(argPath)) {
      workingDirectory = argPath;
    } else if (profileCfg.workingDirectory && isAbsolute(profileCfg.workingDirectory)) {
      workingDirectory = profileCfg.workingDirectory;
    }

    // remove the rows and cols, the wrong value of them will break layout when init create
    const defaultOptions = Object.assign(
      {
        cwd: cwd || workingDirectory,
        splitDirection: undefined,
        shell: profileCfg.shell,
        shellArgs: profileCfg.shellArgs && Array.from(profileCfg.shellArgs)
      },
      extraOptionsFiltered,
      {
        profile: extraOptionsFiltered.profile || profileName,
        uid
      }
    );
    const options = decorateSessionOptions(defaultOptions);
    const DecoratedSession = decorateSessionClass(Session);
    const session = new DecoratedSession(options);
    sessions.set(uid, session);
    return {session, options};
  }

  rpc.on('new', (extraOptions) => {
    console.log('[window] received new session request, extraOptions:', JSON.stringify(extraOptions));
    const {session, options} = createSession(extraOptions);
    console.log('[window] session created, uid:', options.uid, 'pid:', session.pty?.pid ?? 'no pty');

    sessions.set(options.uid, session);
    console.log('[window] emitting session add, uid:', options.uid);
    const info = {
      rows: options.rows,
      cols: options.cols,
      uid: options.uid,
      splitDirection: options.splitDirection,
      shell: session.shell,
      pid: session.pty ? session.pty.pid : null,
      activeUid: options.activeUid ?? undefined,
      profile: options.profile
    };
    sessionInfos.set(options.uid, info);
    // A new pane is part of the tab it splits, and has its theme
    if (options.splitDirection && options.activeUid) {
      themes.split(options.uid, options.activeUid);
      emitThemes();
    }
    rpc.emit('session add', info);

    session.on('data', (data: string) => {
      // Until its terminal exists again, a restored session has nowhere to
      // write. The redraw that follows shows what is missed here.
      if (!sessionsToRestore.has(options.uid)) {
        rpc.emit('session data', data);
      }
    });

    session.on('exit', () => {
      rpc.emit('session exit', {uid: options.uid});
      unsetRendererType(options.uid);
      sessions.delete(options.uid);
      sessionInfos.delete(options.uid);
      sessionsToRestore.delete(options.uid);
      themes.remove(options.uid);
    });
  });

  rpc.on('exit', ({uid}) => {
    const session = sessions.get(uid);
    if (session) {
      session.exit();
    }
  });
  rpc.on('unmaximize', () => {
    window.unmaximize();
  });
  rpc.on('maximize', () => {
    window.maximize();
  });
  rpc.on('minimize', () => {
    window.minimize();
  });
  rpc.on('resize', ({uid, cols, rows}) => {
    const session = sessions.get(uid);
    if (!session) {
      return;
    }
    // A terminal reports its size once it is mounted
    if (sessionsToRestore.delete(uid)) {
      rpc.emit('session data', uid + session.modes.restore());
      session.redraw({cols, rows});
    } else {
      session.resize({cols, rows});
    }
  });
  rpc.on('data', ({uid, data, escaped}) => {
    const session = uid && sessions.get(uid);
    if (session) {
      if (escaped) {
        const escapedData = session.shell?.endsWith('cmd.exe')
          ? `"${data}"` // This is how cmd.exe does it
          : `'${data.replace(/'/g, `'\\''`)}'`; // Inside a single-quoted string nothing is interpreted

        session.write(escapedData);
      } else {
        session.write(data);
      }
    }
  });
  rpc.on('info renderer', ({uid, type}) => {
    // Used in the "About" dialog
    setRendererType(uid, type);
  });
  rpc.on('open external', ({url}) => {
    void shell.openExternal(url);
  });
  rpc.on('open context menu', (selection) => {
    const {createWindow} = app;
    Menu.buildFromTemplate(contextMenuTemplate(createWindow, selection)).popup({window});
  });
  rpc.on('open hamburger menu', ({x, y}) => {
    Menu.getApplicationMenu()!.popup({x: Math.ceil(x), y: Math.ceil(y)});
  });
  // Same deal as above, grabbing the window titlebar when the window
  // is maximized on Windows results in unmaximize, without hitting any
  // app buttons
  const onGeometryChange = () => rpc.emit('windowGeometry change', {isMaximized: window.isMaximized()});
  window.on('maximize', onGeometryChange);
  window.on('unmaximize', onGeometryChange);
  window.on('minimize', onGeometryChange);
  window.on('restore', onGeometryChange);

  window.on('move', () => {
    const position = window.getPosition();
    rpc.emit('move', {bounds: {x: position[0], y: position[1]}});
  });
  rpc.on('close', () => {
    window.close();
  });
  rpc.on('command', (command) => {
    const focusedWindow = BrowserWindow.getFocusedWindow();
    execCommand(command, focusedWindow!);
  });
  // pass on the full screen events from the window to react
  rpc.win.on('enter-full-screen', () => {
    rpc.emit('enter full screen');
  });
  rpc.win.on('leave-full-screen', () => {
    rpc.emit('leave full screen');
  });
  const deleteSessions = () => {
    sessions.forEach((session, key) => {
      session.removeAllListeners();
      session.destroy();
      sessions.delete(key);
    });
    sessionInfos.clear();
    sessionsToRestore.clear();
  };
  // we reset the rpc channel only upon
  // subsequent refreshes (ie: F5)
  let i = 0;
  window.webContents.on('did-navigate', () => {
    if (i++ && !rendererCrashed) {
      deleteSessions();
    }
  });

  // Without its renderer the window is blank, but its sessions still run:
  // load the renderer again and give them back to it.
  window.webContents.on('render-process-gone', (_event, {reason}) => {
    if (reason === 'clean-exit') {
      return;
    }
    rendererCrashed = true;
    sessionInfos.forEach((_info, uid) => sessionsToRestore.add(uid));
    if (!crashGuard.allow()) {
      console.error('[window] the renderer keeps crashing, not reloading it');
      return;
    }
    // Not from inside the event: the crashed renderer is still being torn down
    setTimeout(() => {
      if (!window.isDestroyed()) {
        window.webContents.reload();
      }
    }, 100);
  });

  const handleDroppedURL = (url: string) => {
    const protocol = typeof url === 'string' && new URL(url).protocol;
    if (protocol === 'file:') {
      const path = fileURLToPath(url);
      return {uid: null, data: path, escaped: true};
    } else if (protocol === 'http:' || protocol === 'https:') {
      return {uid: null, data: url};
    }
  };

  // If file is dropped onto the terminal window, navigate and new-window events are prevented
  // and it's path is added to active session.
  window.webContents.on('will-navigate', (event, url) => {
    const data = handleDroppedURL(url);
    if (data) {
      event.preventDefault();
      rpc.emit('session data send', data);
    }
  });
  window.webContents.setWindowOpenHandler(({url}) => {
    const data = handleDroppedURL(url);
    if (data) {
      rpc.emit('session data send', data);
    }
    // Never allow a child window. It would share this renderer's process with
    // Node.js enabled, and Electron before 42.x crashes the process when such a
    // window navigates or closes (https://github.com/electron/electron/pull/52964).
    return {action: 'deny'};
  });

  // expose internals to extension authors
  window.rpc = rpc;
  window.sessions = sessions;

  const load = () => {
    app.plugins.onWindow(window);
  };

  // load plugins
  load();

  const pluginsUnsubscribe = app.plugins.subscribe(() => {
    load();
    window.webContents.send('plugins change');
    updateAppearance();
  });

  // Keep track of focus time of every window, to figure out
  // which one of the existing window is the last focused.
  // Works nicely even if a window is closed and removed.
  const updateFocusTime = () => {
    window.focusTime = process.uptime();
  };

  window.on('focus', () => {
    updateFocusTime();
  });

  // the window can be closed by the browser process itself
  window.clean = () => {
    app.config.winRecord(window);
    rpc.destroy();
    deleteSessions();
    cfgUnsubscribe();
    pluginsUnsubscribe();
  };
  // Ensure focusTime is set on window open. The focus event doesn't
  // fire from the dock (see bug #583)
  updateFocusTime();

  return window;
}
