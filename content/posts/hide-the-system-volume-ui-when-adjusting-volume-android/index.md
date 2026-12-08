---
title: '[Android] Hide the system volume UI when adjusting the volume'
date: '2024-08-06T10:30:03+07:00'
images:
  - android-volume-control.gif
categories:
  - Programming
  - Code Snippets
tags:
  - volume
  - android
  - ionic
  - cordova
summary: This is the default post-Honeycomb volume slider that appears when you press the volume up/down buttons. You cannot hide it on every screen of the system, but you can hide it in your activities. Add this code-snippet to any activity where you want to hide it, and change the volume programmatically.
showFeaturedImage: false
slug: android-hide-the-system-volume-ui-when-adjusting-the-volume
---

## Use Case

I recently built a setting page for my application. I need to control the volume and brightness within my application. The function works fine, but I have a problem: when I slide the bar to adjust the value, the system volume UI also appears on the right side on the device screen.

![](android-volume-control.gif)

In this article, I'll share how to control the volume value without any system notification.

## AudioManager

The [AudioManager](https://developer.android.com/reference/android/media/AudioManager) provides access to volume and ringer mode control. It offers the following methods to adjust the volume of certain streams:

* [adjustVolume(int, int)](https://developer.android.com/reference/android/media/AudioManager#adjustVolume(int,%20int))
* [adjustStreamVolume(int, int, int)](https://developer.android.com/reference/android/media/AudioManager#adjustStreamVolume(int,%20int,%20int))
* [adjustSuggestedStreamVolume(int, int, int)](https://developer.android.com/reference/android/media/AudioManager#adjustSuggestedStreamVolume(int,%20int,%20int))
* [setStreamVolume(int, int, int)](https://developer.android.com/reference/android/media/AudioManager#setStreamVolume(int,%20int,%20int))

All those methods take a `flag`-parameter as their last argument. The flag that is relevant to you is the `FLAG_SHOW_UI`, which:

    Show a toast containing the current volume.

So, to get rid of the Toast, **don't** supply this flag (or the `int`-value **1**); instead, supply all your other flags (if needed) or just **0**:

```java
AudioManager manager = (AudioManager)this.getSystemService(Context.AUDIO_SERVICE);
manager.adjustVolume(AudioManager.ADJUST_RAISE, 0);
```

The above code snippet was tested and works for me on Android 9 and 10. I believe it also works on higher versions.

## References

* [Disable the Volume Toast](https://stackoverflow.com/questions/12163933/disable-the-volume-toast)
* [Android: Hide Volume change bar from device?](https://stackoverflow.com/questions/14563208/android-hide-volume-change-bar-from-device)
* [Modify set volume flags](https://github.com/clovelCed/cordova-plugin-audiomanagement/pull/3/commits)
