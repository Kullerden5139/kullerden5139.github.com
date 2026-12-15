import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { tx } from '../game/i18n';

export interface RewardedAdResult {
  rewarded: boolean;
  unavailable?: boolean;
  message?: string;
}

export interface AdCapabilities {
  isNative: boolean;
  testingMode: boolean;
}

const TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';

const BANNER_ID = (import.meta.env.VITE_ADMOB_BANNER_ID || '').trim() || TEST_BANNER_ID;
const INTERSTITIAL_ID = (import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || '').trim() || TEST_INTERSTITIAL_ID;
const REWARDED_ID = (import.meta.env.VITE_ADMOB_REWARDED_ID || '').trim() || TEST_REWARDED_ID;

const COOLDOWN_SEC = Math.max(
  30,
  Number.parseInt(
    import.meta.env.VITE_AD_INTERSTITIAL_COOLDOWN_SEC ||
      import.meta.env.VITE_INTERSTITIAL_COOLDOWN ||
      '70',
    10
  ) || 70
);
const INTERSTITIAL_COOLDOWN_MS = COOLDOWN_SEC * 1000;

const TEST_FLAG = (
  import.meta.env.VITE_ADMOB_TEST_MODE ??
  import.meta.env.VITE_ADMOB_TESTING ??
  ''
).trim();

const IS_TESTING =
  TEST_FLAG === 'true' ||
  (TEST_FLAG !== 'false' &&
    (BANNER_ID === TEST_BANNER_ID ||
      INTERSTITIAL_ID === TEST_INTERSTITIAL_ID ||
      REWARDED_ID === TEST_REWARDED_ID));

let initialized = false;
let initPromise: Promise<void> | null = null;
let desiredBannerVisible = false;
let bannerActive = false;
let interstitialLoaded = false;
let interstitialLoading = false;
let rewardedLoaded = false;
let rewardedLoading = false;
let lastInterstitialAt = 0;

const listeners: PluginListenerHandle[] = [];

export function getAdCapabilities(): AdCapabilities {
  return {
    isNative: Capacitor.isNativePlatform(),
    testingMode: IS_TESTING,
  };
}

async function preloadInterstitial(): Promise<void> {
  if (!Capacitor.isNativePlatform() || interstitialLoaded || interstitialLoading) return;
  interstitialLoading = true;
  try {
    await AdMob.prepareInterstitial({
      adId: INTERSTITIAL_ID,
      isTesting: IS_TESTING,
    });
    interstitialLoaded = true;
  } catch {
    interstitialLoaded = false;
  } finally {
    interstitialLoading = false;
  }
}

async function preloadRewarded(): Promise<void> {
  if (!Capacitor.isNativePlatform() || rewardedLoaded || rewardedLoading) return;
  rewardedLoading = true;
  try {
    await AdMob.prepareRewardVideoAd({
      adId: REWARDED_ID,
      isTesting: IS_TESTING,
    });
    rewardedLoaded = true;
  } catch {
    rewardedLoaded = false;
  } finally {
    rewardedLoading = false;
  }
}

export async function initAds(): Promise<void> {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (!Capacitor.isNativePlatform()) {
      initialized = true;
      return;
    }

    try {
      await AdMob.initialize({
        initializeForTesting: IS_TESTING,
      });

      // Non-blocking GDPR / UMP consent check if configured in AdMob console
      AdMob.requestConsentInfo()
        .then((info) => {
          if (info.isConsentFormAvailable && info.status === 'REQUIRED') {
            return AdMob.showConsentForm().catch(() => undefined);
          }
          return undefined;
        })
        .catch(() => undefined);

      listeners.push(
        await AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
          interstitialLoaded = true;
        }),
        await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => {
          interstitialLoaded = false;
        }),
        await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
          interstitialLoaded = false;
          void preloadInterstitial();
        }),
        await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => {
          interstitialLoaded = false;
          void preloadInterstitial();
        }),
        await AdMob.addListener(RewardAdPluginEvents.Loaded, () => {
          rewardedLoaded = true;
        }),
        await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
          rewardedLoaded = false;
        })
      );

      initialized = true;
      void preloadInterstitial();
      void preloadRewarded();
    } catch {
      initialized = true;
    }
  })();

  return initPromise;
}

export async function showMenuBanner(): Promise<void> {
  desiredBannerVisible = true;
  if (!Capacitor.isNativePlatform()) return;

  await initAds();
  if (!desiredBannerVisible || bannerActive) return;

  try {
    bannerActive = true;
    await AdMob.showBanner({
      adId: BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: IS_TESTING,
    });
  } catch {
    bannerActive = false;
  }
}

export async function hideMenuBanner(): Promise<void> {
  desiredBannerVisible = false;
  if (!Capacitor.isNativePlatform() || !bannerActive) return;

  bannerActive = false;
  try {
    await AdMob.removeBanner();
  } catch {
    try {
      await AdMob.hideBanner();
    } catch {
      // ignore
    }
  }
}

export async function showInterstitial(_reason: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;

  const now = Date.now();
  if (now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) {
    return false;
  }

  await initAds();

  if (!interstitialLoaded) {
    await preloadInterstitial();
  }
  if (!interstitialLoaded) {
    return false;
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const handles: PluginListenerHandle[] = [];
    const cleanup = (shown: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      handles.forEach((h) => void h.remove());
      interstitialLoaded = false;
      if (shown) lastInterstitialAt = Date.now();
      void preloadInterstitial();
      resolve(shown);
    };

    const timer = window.setTimeout(() => cleanup(false), 45000);

    Promise.all([
      AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => cleanup(true)),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => cleanup(false)),
    ])
      .then((added) => {
        handles.push(...added);
        return AdMob.showInterstitial();
      })
      .catch(() => cleanup(false));
  });
}

export async function showRewarded(_rewardKind: string): Promise<RewardedAdResult> {
  if (!Capacitor.isNativePlatform()) {
    return {
      rewarded: false,
      unavailable: true,
      message: tx(
        'Ödüllü reklamlar yalnızca Android (AdMob) sürümünde aktiftir.',
        'Rewarded ads are only available in the Android (AdMob) build.'
      ),
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      rewarded: false,
      unavailable: true,
      message: tx('İnternet bağlantısı bulunamadı.', 'No internet connection found.'),
    };
  }

  await Promise.race([
    initAds(),
    new Promise<void>((resolve) => window.setTimeout(resolve, 3500)),
  ]);

  if (!rewardedLoaded) {
    await Promise.race([
      preloadRewarded(),
      new Promise<void>((resolve) => window.setTimeout(resolve, 4500)),
    ]);
  }
  if (!rewardedLoaded) {
    return {
      rewarded: false,
      unavailable: true,
      message: tx(
        'Reklam yüklenemedi. İnternet bağlantısı kontrol ediliyor.',
        'Could not load ad. Checking internet connection.'
      ),
    };
  }

  return new Promise<RewardedAdResult>((resolve) => {
    let settled = false;
    let earned = false;
    const handles: PluginListenerHandle[] = [];

    const finish = (res: RewardedAdResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      handles.forEach((h) => void h.remove());
      rewardedLoaded = false;
      void preloadRewarded();
      resolve(res);
    };

    const timer = window.setTimeout(() => {
      finish({
        rewarded: earned,
        unavailable: !earned,
        message: earned
          ? undefined
          : tx('Reklam zaman aşımına uğradı.', 'Ad request timed out.'),
      });
    }, 90000);

    Promise.all([
      AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        earned = true;
      }),
      AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
        if (earned) {
          finish({ rewarded: true });
        } else {
          finish({
            rewarded: false,
            unavailable: false,
            message: tx(
              'Ödülü almak için reklamı kapatmadan tamamlamalısın.',
              'Watch the full ad without closing to earn the reward.'
            ),
          });
        }
      }),
      AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
        finish({
          rewarded: false,
          unavailable: true,
          message: tx('Reklam gösterilemedi.', 'Could not display the ad.'),
        });
      }),
    ])
      .then((added) => {
        handles.push(...added);
        return AdMob.showRewardVideoAd();
      })
      .then((rewardItem) => {
        if (rewardItem && Number(rewardItem.amount) > 0) {
          earned = true;
        }
      })
      .catch(() => {
        finish({
          rewarded: false,
          unavailable: true,
          message: tx('Reklam oynatılırken bir hata oluştu.', 'An error occurred while playing the ad.'),
        });
      });
  });
}

export function disposeAds(): void {
  listeners.splice(0).forEach((h) => void h.remove());
  void hideMenuBanner();
}
