// Na web não há notificações push nativas — nada a fazer.
export async function getPushToken(): Promise<string | null> {
  return null;
}

export function onPushTokenRefresh(_listener: (token: string) => void): () => void {
  return () => {};
}

export function getCurrentPushToken(): string | null {
  return null;
}
