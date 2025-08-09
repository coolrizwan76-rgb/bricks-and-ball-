// Extend the Window interface to include the adsbygoogle object
declare global {
  interface Window {
    adsbygoogle?: {
      push: (params: {}) => void;
    };
  }
}

// State to manage ad requests
let adRequestInProgress = false;
const AD_COOLDOWN_SECONDS = 90; // Cooldown between ads (in seconds)
let lastAdShownTime = 0;

/**
 * Removes leftover AdSense elements from the DOM to prevent errors
 * on subsequent ad requests in a Single-Page Application.
 */
const cleanupOldAds = () => {
  try {
    const adElements = document.querySelectorAll('ins.adsbygoogle');
    adElements.forEach(ad => {
      // AdSense often wraps the <ins> tag in a container div for overlays.
      // Removing the parent might be necessary. This is a heuristic.
      if (ad.parentElement && ad.parentElement.id.startsWith('asw-')) {
        ad.parentElement.remove();
      } else {
        ad.remove();
      }
    });

    // Also, directly remove the iframe containers if they are left behind.
    const adIframeContainers = document.querySelectorAll('div[id^="google_ads_iframe"]');
    adIframeContainers.forEach(container => container.remove());
  } catch (e) {
      console.error("Error cleaning up old ads:", e);
  }
};


/**
 * Attempts to show a Google AdSense interstitial ad.
 * This function includes cooldown logic and cleans up old ad elements
 * to ensure reliability in a Single-Page Application.
 * 
 * @returns {boolean} - True if an ad request was attempted, false otherwise.
 */
export const showInterstitialAd = (): boolean => {
  const now = Date.now();

  // 1. Check if an ad request is already in progress to prevent duplicate calls.
  if (adRequestInProgress) {
    console.log("Ad request is already in progress. Skipping.");
    return false;
  }

  // 2. Check if the cooldown period has passed since the last ad was shown.
  if (now - lastAdShownTime < AD_COOLDOWN_SECONDS * 1000) {
    const timeLeft = AD_COOLDOWN_SECONDS - Math.round((now - lastAdShownTime) / 1000);
    console.log(`Ad request is on cooldown. Try again in ${timeLeft} seconds.`);
    return false;
  }

  // 3. Check if the AdSense script is available on the window object.
  if (window.adsbygoogle) {
    console.log("Requesting interstitial ad from Google AdSense...");
    try {
      // **FIX:** Clean up remnants of old ads before requesting a new one.
      cleanupOldAds();

      // Set the flag to indicate a request is happening.
      adRequestInProgress = true;
      
      // This is the standard method to request an ad.
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      
      // Assuming the request is successful, update the timestamp for the cooldown.
      lastAdShownTime = now;

      // Reset the "in progress" flag after a short delay.
      // This prevents issues if the user closes the ad very quickly.
      setTimeout(() => {
        adRequestInProgress = false;
      }, 2000); // 2-second gate to prevent rapid re-calls.

      return true;
    } catch (e) {
      console.error("AdSense request failed:", e);
      adRequestInProgress = false; // Reset the flag on error.
      return false;
    }
  } else {
    console.warn("AdSense script not loaded or blocked. Skipping ad display.");
    return false;
  }
};
