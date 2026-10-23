export const isUpgradeRequired = (data: {
  code?: unknown;
  upgradeUrl?: unknown;
}): boolean =>
  data.code === "UPGRADE_REQUIRED" || typeof data.upgradeUrl === "string";
