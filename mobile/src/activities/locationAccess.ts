export type ForegroundLocationPermission = {
  granted: boolean;
  canAskAgain: boolean;
};

export type ForegroundLocationAccessResult =
  | { granted: true }
  | {
      granted: false;
      reason: 'denied' | 'blocked' | 'services_disabled' | 'unavailable';
    };

type ForegroundLocationAccessDependencies = {
  getPermissions: () => Promise<ForegroundLocationPermission>;
  requestPermissions: () => Promise<ForegroundLocationPermission>;
  hasServicesEnabled: () => Promise<boolean>;
};

export async function requestForegroundLocationAccess(
  dependencies: ForegroundLocationAccessDependencies,
): Promise<ForegroundLocationAccessResult> {
  try {
    let permission = await dependencies.getPermissions();

    if (!permission.granted && permission.canAskAgain) {
      permission = await dependencies.requestPermissions();
    }

    if (!permission.granted) {
      return {
        granted: false,
        reason: permission.canAskAgain ? 'denied' : 'blocked',
      };
    }

    if (!(await dependencies.hasServicesEnabled())) {
      return { granted: false, reason: 'services_disabled' };
    }

    return { granted: true };
  } catch {
    return { granted: false, reason: 'unavailable' };
  }
}
