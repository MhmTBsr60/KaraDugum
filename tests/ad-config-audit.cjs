'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{configure}=require('../scripts/configure-ads.cjs');
const rewarded='ca-app-pub-6340528165840202/1111111111',interstitial='ca-app-pub-6340528165840202/2222222222';
const units=require('../admob-units.json');assert.equal(configure({KD_ADS_MODE:'live'}).rewardedUnitId,units.rewardedUnitId);assert.equal(configure({KD_ADS_MODE:'live'}).interstitialUnitId,units.interstitialUnitId);
const live={KD_ADS_MODE:'live',ADMOB_REWARDED_AD_UNIT_ID:rewarded,ADMOB_INTERSTITIAL_AD_UNIT_ID:interstitial};
assert.equal(configure({}).mode,'test');assert(configure({}).rewardedUnitId.includes('3940256099942544'));
assert.deepEqual(configure(live),{mode:'live',applicationId:'ca-app-pub-6340528165840202~8704733869',rewardedUnitId:rewarded,interstitialUnitId:interstitial});
for(const env of [
 {KD_ADS_MODE:'invalid'}, {KD_ADS_MODE:'live'}, {...live,ADMOB_REWARDED_AD_UNIT_ID:''},
 {...live,ADMOB_INTERSTITIAL_AD_UNIT_ID:'ca-app-pub-6340528165840202~8704733869'},
 {...live,ADMOB_REWARDED_AD_UNIT_ID:'ca-app-pub-3940256099942544/5224354917'},
 {...live,ADMOB_INTERSTITIAL_AD_UNIT_ID:'ca-app-pub-9999999999999999/2222222222'},
 {...live,ADMOB_INTERSTITIAL_AD_UNIT_ID:rewarded}, {...live,ADMOB_REWARDED_AD_UNIT_ID:rewarded+' '}
])assert.throws(()=>configure(env,{}),'Invalid live configuration must stop the build');
const workflow=fs.readFileSync('.github/workflows/android-apk.yml','utf8'),java=fs.readFileSync('MainActivity.java','utf8');
assert(workflow.includes("apply from: rootProject.file('android-dependencies.gradle')"));
assert(fs.readFileSync('android-dependencies.gradle','utf8').includes('user-messaging-platform:4.0.0'));
for(const file of ['privacy-policy.html','privacy-settings.js','AdConsentGate.java'])assert(workflow.includes('cp '+file+' app/src/main/'),'APK missing '+file);
for(const name of ['REWARDED_AD_UNIT_ID','INTERSTITIAL_AD_UNIT_ID'])assert(java.includes('BuildConfig.'+name));
assert(!java.includes('3940256099942544'),'Main activity must not hard-code sample units');
for(const method of ['loadRewarded()','showRewarded(final String purpose, final String rewardOwner)','loadInterstitial()','onLevelCompletedForAds(int level)']){
 const start=java.indexOf('private void '+method),end=java.indexOf('\n    private ',start+1);assert(start>=0);assert(java.slice(start,end<0?undefined:end).includes('!adsAllowed()'),method+' must check UMP permission');
}
assert(java.includes('generation != adGeneration || !adsAllowed()'),'Late ad-load callbacks must not restore stale ads');
assert(java.includes('policy.getSettings().setJavaScriptEnabled(false)'),'Policy viewer must not run scripts');
assert(java.includes('consentGate.destroy()'),'Consent callbacks must stop with the activity');
for(const token of ['setAgeRestrictedTreatment(audience.restrictedAds()', 'PublisherPrivacyPersonalizationState.DISABLED', 'MAX_AD_CONTENT_RATING_G', 'TAG_FOR_CHILD_DIRECTED_TREATMENT_TRUE', 'extras.putString("npa", "1")', '.setTagForUnderAgeOfConsent(audience.restrictedAds())'])assert(java.includes(token),'Restricted child/unknown ad wiring is missing: '+token);
assert(!java.includes('TAG_FOR_UNDER_AGE_OF_CONSENT_TRUE'),'Use age treatment/TFCD in Ads; do not simultaneously enable legacy TFCD and TFUA');
for(const method of ['loadInterstitial()','onLevelCompletedForAds(int level)']){
 const start=java.indexOf('private void '+method),end=java.indexOf('\n    private ',start+1);
 assert(java.slice(start,end<0?undefined:end).includes('!audience.allowInterstitials()'),'Restricted audiences must neither preload nor show interstitials');
}
console.log('PASS: explicit test/live ad builds; absent/malformed/sample/wrong-publisher/duplicate units rejected; UMP permission checks, stale ad guards and offline policy packaging');

const configureBody=java.slice(java.indexOf('private void configureAudienceAds()'),java.indexOf('private AdRequest createAdRequest()'));
assert.equal((configureBody.match(/setMaxAdContentRating/g)||[]).length,1);
assert(configureBody.indexOf('setMaxAdContentRating')<configureBody.indexOf('if (audience.restrictedAds())'),'G cap must apply to adult and restricted requests');

// Recovery must still respect the original permission gate and keep reward delivery inside the SDK earned callback.
assert(java.includes('consentRetryGate.canAttempt(android.os.SystemClock.elapsedRealtime())) consentGate.retry()'));
assert(java.includes('error.getDomain() + "/" + error.getCode()'));
assert(java.includes('else if (purpose.startsWith("wheel:")) send("wheelAdUnavailable"'));
const show=java.slice(java.indexOf('private void showRewarded(final String purpose, final String rewardOwner)'),java.indexOf('private void loadInterstitial()'));
assert.equal((show.match(/recordReward\(/g)||[]).length,1);
assert(show.includes('ad.show(this, reward -> {'));
assert(show.includes('if (rewardEarned[0]) return;'));
assert(show.includes('if (!rewardEarned[0]) rewardUnavailable(purpose, "CANCELLED")'));
