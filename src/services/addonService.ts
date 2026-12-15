export interface AddonStatus {
  id: string;
  name: string;
  description: string;
  added: boolean;
  enabled: boolean;
}

const ADDON_STORAGE_KEY = 'cag_addons_config';

interface StoredAddons {
  [addonId: string]: {
    added: boolean;
    enabled: boolean;
  };
}

function getStoredAddons(): StoredAddons {
  try {
    const raw = localStorage.getItem(ADDON_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredAddons(data: StoredAddons) {
  try {
    localStorage.setItem(ADDON_STORAGE_KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('cag_addon_update'));
  } catch {}
}

export function isHalloweenAdded(): boolean {
  const data = getStoredAddons();
  return Boolean(data['halloween']?.added);
}

export function isHalloweenEnabled(): boolean {
  const data = getStoredAddons();
  return Boolean(data['halloween']?.added && data['halloween']?.enabled);
}

export function addHalloweenAddon() {
  const data = getStoredAddons();
  data['halloween'] = {
    added: true,
    enabled: false,
  };
  saveStoredAddons(data);
}

export function enableHalloweenAddon() {
  const data = getStoredAddons();
  data['halloween'] = {
    added: true,
    enabled: true,
  };
  saveStoredAddons(data);
}

export function disableHalloweenAddon() {
  const data = getStoredAddons();
  if (data['halloween']) {
    data['halloween'].enabled = false;
  }
  saveStoredAddons(data);
}
