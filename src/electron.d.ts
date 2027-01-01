export {};

declare global {
  interface Window {
    appUpdates?: {
      onAvailable: (callback: (version: string) => void) => void;
      openDownload: () => void;
    };
  }
}