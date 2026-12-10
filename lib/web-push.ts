/**
 * 브라우저 Push 구독을 만들고 seesaw-api(/api/push)에 등록한다.
 */

type VapidPublicKeyResponse = Readonly<{
  publicKey: string;
}>;

type PushSubscriptionJson = Readonly<{
  endpoint?: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
}>;

async function getVapidPublicKey(): Promise<string> {
  const response = await fetch('/api/push/vapid-public-key', {
    headers: {
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`VAPID 공개 키를 조회할 수 없습니다. status=${response.status}`);
  }

  const data = (await response.json()) as VapidPublicKeyResponse;
  return data.publicKey;
}

function urlBase64ToArrayBuffer(base64UrlString: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64UrlString.length % 4)) % 4);
  const base64 = (base64UrlString + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputBuffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(outputBuffer);

  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }

  return outputBuffer;
}

async function savePushSubscription(siteId: string, subscription: PushSubscription): Promise<void> {
  const subscriptionJson = subscription.toJSON() as PushSubscriptionJson;
  const endpoint = subscriptionJson.endpoint;
  const p256dh = subscriptionJson.keys?.p256dh;
  const auth = subscriptionJson.keys?.auth;

  if (!endpoint || !p256dh || !auth) {
    throw new Error('푸시 구독 정보가 올바르지 않습니다.');
  }

  const response = await fetch('/api/push/subscriptions', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      siteId,
      endpoint,
      keys: {
        p256dh,
        auth
      }
    })
  });

  if (!response.ok) {
    throw new Error(`푸시 구독 정보를 저장할 수 없습니다. status=${response.status}`);
  }
}

export async function subscribePushNotification(
  siteId: string,
  registration: globalThis.ServiceWorkerRegistration,
  requestPermission: boolean
): Promise<PushSubscription | null> {
  if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) {
    throw new Error('이 브라우저는 Web Push를 지원하지 않습니다.');
  }

  const permission = requestPermission ? await Notification.requestPermission() : Notification.permission;
  if (permission !== 'granted') {
    return null;
  }

  const currentSubscription = await registration.pushManager.getSubscription();
  if (currentSubscription) {
    await savePushSubscription(siteId, currentSubscription);
    window.dispatchEvent(new CustomEvent('seesaw:push-subscribed', { detail: currentSubscription.toJSON() }));
    return currentSubscription;
  }

  const publicKey = await getVapidPublicKey();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToArrayBuffer(publicKey)
  });

  await savePushSubscription(siteId, subscription);
  window.dispatchEvent(new CustomEvent('seesaw:push-subscribed', { detail: subscription.toJSON() }));
  return subscription;
}

/**
 * 알림 설정에서 웹 푸시를 켤 때 호출한다. 사용자 클릭 직후 권한을 먼저 요청해야 브라우저가 권한 창을 띄운다.
 */
export async function enableWebPush(siteId: string): Promise<void> {
  if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) {
    throw new Error('이 브라우저는 웹 푸시를 지원하지 않습니다. iOS는 홈 화면에 추가한 앱에서 설정해 주세요.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('브라우저 알림 권한이 허용되지 않았습니다.');
  }

  const registration = await navigator.serviceWorker.ready;
  await subscribePushNotification(siteId, registration, false);
}
