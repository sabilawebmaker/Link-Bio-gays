export function isProfileOwnedStoragePath(path: string | null, profileId: string): path is string {
  if (!path || !profileId) return false;

  const [ownerId, ...objectPath] = path.split("/");
  return (
    ownerId === profileId &&
    objectPath.length > 0 &&
    objectPath.every((segment) => segment !== "" && segment !== "." && segment !== "..")
  );
}