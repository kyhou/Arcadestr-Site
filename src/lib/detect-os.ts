import type { Arch, Os } from './releases';

type UAData = {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string; bitness?: string }>;
};

export function detectOs(): Os | null {
  const browser = navigator as Navigator & { userAgentData?: UAData };
  const platform = (browser.userAgentData?.platform || browser.platform || browser.userAgent).toLowerCase();
  if (/android|iphone|ipad/i.test(browser.userAgent)) return null;
  if (platform.includes('win')) return 'windows';
  if (platform.includes('mac')) return 'macos';
  if (platform.includes('linux') || platform.includes('x11')) return 'linux';
  return null;
}

/**
 * Best-effort CPU architecture. Returns null when the browser won't say
 * (Safari reports an Intel UA and a generic "Apple GPU" on every Mac).
 */
export async function detectArch(): Promise<Arch | null> {
  const uaData = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
  try {
    // Chromium-based browsers.
    const { architecture } = (await uaData?.getHighEntropyValues?.(['architecture'])) ?? {};
    if (architecture === 'arm') return 'arm64';
    if (architecture === 'x86') return 'x86_64';
  } catch {}

  if (/aarch64|arm64/i.test(navigator.userAgent)) return 'arm64';

  // Firefox exposes the real GPU, which identifies Apple Silicon vs Intel Macs.
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/Apple M\d/i.test(renderer)) return 'arm64';
    if (/Intel|AMD|Radeon|NVIDIA/i.test(renderer)) return 'x86_64';
  } catch {}

  return null;
}
