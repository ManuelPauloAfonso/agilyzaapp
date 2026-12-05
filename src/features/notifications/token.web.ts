// Na web não há notificações push nativas — nada a fazer.
export function getEasProjectId(): string | undefined {
  return undefined;
}

export async function getExpoPushToken(): Promise<string | null> {
  return null;
}

export function getCurrentPushToken(): string | null {
  return null;
}
