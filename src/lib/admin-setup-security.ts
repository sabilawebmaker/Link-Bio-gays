export function isAdminSetupSecretValid(
  providedSecret: string,
  configuredSecret: string | undefined,
): boolean {
  if (!configuredSecret || !providedSecret) return false;
  return providedSecret === configuredSecret;
}