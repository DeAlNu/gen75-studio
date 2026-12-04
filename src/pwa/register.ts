import type { PwaStore } from './status';

/** Cache name prefix; must match PREFIX in tools/pwa/sw.template.js. */
export const CACHE_PREFIX = 'gen75-studio-';

/** Minimum time between automatic checks when the tab becomes visible again. */
export const RECHECK_MS = 30 * 60 * 1000;

const VERSION_TIMEOUT_MS = 1500;
/** Refilling the cache downloads every app file, so it gets more time. */
const HEAL_TIMEOUT_MS = 20000;

export interface WorkerLike {
  readonly state: string;
  postMessage(message: unknown, transfer: Transferable[]): void;
  postMessage(message: unknown): void;
  addEventListener(type: 'statechange', listener: () => void): void;
}

export interface RegistrationLike {
  readonly installing: WorkerLike | null;
  readonly waiting: WorkerLike | null;
  readonly active: WorkerLike | null;
  addEventListener(type: 'updatefound', listener: () => void): void;
  update(): Promise<unknown>;
  unregister(): Promise<boolean>;
}

export interface ContainerLike {
  readonly controller: WorkerLike | null;
  register(url: string): Promise<RegistrationLike>;
  addEventListener(type: 'controllerchange', listener: () => void): void;
}

export interface PwaEnv {
  store: PwaStore;
  /** navigator.serviceWorker, or undefined when not available. */
  container: ContainerLike | undefined;
  reload(): void;
  now(): number;
  cacheNames?(): Promise<string[]>;
  deleteCache?(name: string): Promise<boolean>;
  hasCache?(name: string): Promise<boolean>;
}

/**
 * Follows the service worker life cycle and turns it into app status. A first install means
 * "ready offline"; an install while a version is already active means "update waiting".
 */
export function watchRegistration(reg: RegistrationLike, store: PwaStore): void {
  const set = store.setState;

  const track = (worker: WorkerLike): void => {
    const firstInstall = reg.active === null;
    if (firstInstall) set({ offline: 'installing' });
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') {
        if (firstInstall) set({ offline: 'ready' });
        else set({ updateReady: true });
      } else if (worker.state === 'redundant' && firstInstall && store.getState().offline === 'installing') {
        set({ offline: 'error' });
      }
    });
  };

  if (reg.active || reg.waiting) set({ offline: 'ready' });
  if (reg.waiting && reg.active) set({ updateReady: true });
  if (reg.installing) track(reg.installing);
  reg.addEventListener('updatefound', () => {
    if (reg.installing) track(reg.installing);
  });
}

/** Sends a message to the worker and waits for one reply over a message channel; null on timeout. */
function askWorker(worker: WorkerLike, message: unknown, timeoutMs: number): Promise<unknown> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      resolve(null);
    }, timeoutMs);
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data);
    };
    worker.postMessage(message, [channel.port2]);
  });
}

/** Asks the worker for the cache version; null on timeout or an unknown reply. */
export async function queryVersion(worker: WorkerLike, timeoutMs = VERSION_TIMEOUT_MS): Promise<string | null> {
  const answer = (await askWorker(worker, { type: 'VERSION' }, timeoutMs)) as { version?: unknown } | null;
  return typeof answer?.version === 'string' ? answer.version : null;
}

/** Asks the worker to refill its cache when missing; true when the worker reports success. */
export async function requestHeal(worker: WorkerLike, timeoutMs = HEAL_TIMEOUT_MS): Promise<boolean> {
  const answer = (await askWorker(worker, { type: 'HEAL' }, timeoutMs)) as { ok?: unknown } | null;
  return answer?.ok === true;
}

export function createPwa(env: PwaEnv) {
  const { store } = env;
  let registration: RegistrationLike | null = null;
  let switching = false;
  let reloading = false;

  async function start(workerUrl: string): Promise<void> {
    const container = env.container;
    if (!container) {
      store.setState({ offline: 'unsupported' });
      return;
    }
    // Reload only when the user asked for the update: claim() during the first install also
    // fires controllerchange and must not reload the page.
    container.addEventListener('controllerchange', () => {
      if (!switching || reloading) return;
      reloading = true;
      env.reload();
    });
    try {
      registration = await container.register(workerUrl);
    } catch {
      store.setState({ offline: 'error' });
      return;
    }
    store.setState({ checkedAt: env.now() });
    watchRegistration(registration, store);
    await refreshVersion();
  }

  /** Asks to use the new version; the page reloads after the new worker takes over. */
  function applyUpdate(): boolean {
    const waiting = registration?.waiting;
    if (!waiting) return false;
    switching = true;
    waiting.postMessage({ type: 'SKIP_WAITING' });
    return true;
  }

  async function checkForUpdate(): Promise<boolean> {
    if (!registration || store.getState().checking) return false;
    store.setState({ checking: true });
    try {
      await registration.update();
      return true;
    } catch {
      return false;
    } finally {
      store.setState({ checking: false, checkedAt: env.now() });
    }
  }

  /** Called when the tab becomes visible; checks only if the last check was long ago. */
  async function recheckIfStale(): Promise<boolean> {
    const last = store.getState().checkedAt;
    if (last !== null && env.now() - last < RECHECK_MS) return false;
    return checkForUpdate();
  }

  async function refreshVersion(): Promise<void> {
    const worker = env.container?.controller ?? registration?.active ?? null;
    if (!worker) return;
    const version = await queryVersion(worker);
    store.setState({ version });
    if (version !== null) await verifyCache(worker, version);
  }

  /**
   * A registration can outlive its cache (removed while another tab still used the worker, or
   * evicted by the browser). "Ready offline" is kept only when this version's cache really exists.
   */
  async function verifyCache(worker: WorkerLike, version: string): Promise<void> {
    if (!env.hasCache) return;
    const name = `${CACHE_PREFIX}${version}`;
    if (await env.hasCache(name)) return;
    store.setState({ offline: 'installing' });
    const ok = await requestHeal(worker);
    store.setState({ offline: ok && (await env.hasCache(name)) ? 'ready' : 'error' });
  }

  /** Removes the service worker and the app file cache. User data (IndexedDB, localStorage) is not touched. */
  async function removeOfflineData(): Promise<void> {
    if (registration) await registration.unregister();
    const names = (await env.cacheNames?.()) ?? [];
    await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX)).map((n) => env.deleteCache?.(n)));
    registration = null;
    store.setState({ offline: 'idle', updateReady: false, version: null });
  }

  return { start, applyUpdate, checkForUpdate, recheckIfStale, refreshVersion, removeOfflineData };
}

export type Pwa = ReturnType<typeof createPwa>;
