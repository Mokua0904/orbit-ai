function envFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return value === "true" || value === "1";
}


export const frontendFeatures = {
  apiKeys: true,
  auditLog: true,
  aiChat: true,
  knowledge: true,
  stripe: false,
};