---
title: Setup the dropdown terminal in maxOS with iTerm2
date: '2021-03-23T08:44:48+00:00'
authors:
  - ngoclb
images:
  - 2021/03/dropdown-iterm2.png
categories:
  - Programming
tags:
  - cli
  - dropdown
  - guake
  - iterm2
source: https://blog.mestwin.net/drop-down-terminal-in-macos-with-iterm2/
slug: setup-the-dropdown-terminal-in-maxos-with-iterm2
---
Recently I switched from my ThinkPad to MacBook Pro. Coming from Linux world I soon started missing some of my previous favorite tools.

One of them is _Guake_ – a drop-down terminal tool. There’s no macOS version of it but luckily there’s a way to get terminal with similar behaviour on macOS.
<!--more-->

### Installation

At first we have to install and run the _iTerm2_, an open-source replacement for macOS _Terminal_ tool.

Install _iTerm2_ via _Homebrew_.

    brew cask install iterm2


Or download it from the [website][1].

### Configuration

As you might expect it doesn’t work like _Guake_ out-of-the-box, we have to configure it a little bit.

At first we have to set our keyboard shortcut (_hotkey_) to open our terminal window instantly. It’s up to you what key combination you choose. In my case it was: **&#91;⌃+&#96;&#93;**.

Go to **Preferences → Keys → Hotkey** and check the **Show/ hide all windows with a system-wide hotkey** checbox and choose your hotkey combination.

![][2]

You can show/hide the terminal using hotkey right now. But we have to set some more options: terminal display position and appearance on the screen with cursor.

Go to **Preferences → Profiles → Window tab** and set **Style** to **Full-Width Top of Screen** and **Screen** to **Screen with Cursor**.

![][3]

Good idea is also to exclude _iTerm2_ from the Dock and application switcher **&#91;⌘+Tab&#93;**.

Go to **Preferences → Appearance** and check the **Exclude from Dock and ⌘-Tab Switcher**.

![][4]

### Run on startup

Your drop-down terminal is almost ready to go but it won’t run when you’ll restart your machine. To start _iTerm_ automatically on system startup you need to configure it.

Go to **System Preferences → Users and Groups**. Then choose your user and go to **Login Items** tab. Add new item with **&#91;+&#93;** button and choose **iTerm** application from **Applications** folder.

Don’t forget to click the lock icon to make changes.

### Testing

Here you go. You’re ready to use your drop-down terminal.

Use you hotkey combination and you should see the result.

![][5]

Good luck!

 [1]: https://www.iterm2.com/
 [2]: /images/2021/03/macbook-guake1-1024x474.png
 [3]: /images/2021/03/macbook-guake2-1024x630.png
 [4]: /images/2021/03/macbook-guake4-1024x574.png
 [5]: /images/2021/03/dropdown-iterm2.png
