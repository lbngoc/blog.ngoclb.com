---
title: 'Install canvas on Mac M1 (Apple Silicon): command failed node-pre-gyp install --fallback-to-build'
date: '2025-02-13T09:54:25+07:00'
authors:
  - ngoclb
slug: command-failed-node-pre-gyp-install-fallback-to-build
images:
  - node-gyp-installed-failed.png
categories:
  - Note
  - Programming
tags:
  - nodejs
  - npm
  - m1
summary: This article details troubleshooting and resolving node-gyp issues when revisiting an old Ionic v4 project. The main problem occurred during npm install due to a Python version mismatch. After reviewing error logs, the issue was identified as using Python 3.13 with node-gyp@10.1.0, despite node-gyp requiring Python >= 3.12.
toc: false
---

I recently returned to an old project built on Ionic v4 from four years ago. However, when attempting to install all modules using the command `npm install`, the process failed with an error related to `node-gyp`. I distinctly remember the project running and building successfully without any issues in the past.

Let's dive into what went wrong this time!

---

## Identifying the Problem

While investigating the issue using the error details from the log:

```log
npm ERR! command failed
npm ERR! command sh -c node-pre-gyp install --fallback-to-build
```

A quick Google search provided numerous results:

![node-pre-gyp-install--fallback-to-build-results](node-pre-gyp-install--fallback-to-build-results.png)

After trying many solutions without success, I revisited the full log details to pinpoint the core issue. I found a critical line about the Python version:

```log
npm ERR! gyp info it worked if it ends with ok
npm ERR! gyp info using node-gyp@10.1.0
npm ERR! gyp info using node@18.20.6 | darwin | arm64
npm ERR! gyp info find Python using Python version 3.13.0 found at "/opt/homebrew/opt/python@3.13/bin/python3.13"
npm ERR! gyp info spawn /opt/homebrew/opt/python@3.13/bin/python3.13
```

The [node-gyp README](https://github.com/nodejs/node-gyp?tab=readme-ov-file#installation) includes an important note:

> **Important**
> Python >= v3.12 requires node-gyp >= v10

Aha! The issue became clear.

---

## Solution

In my development environment:

- node-gyp: 10.1.0
- Node.js: v18.20.6
- Python: 3.13.0
- OS: macOS Sonoma 14.6.1 arm64

While my environment matched the requirement `Python >= v3.12 requires node-gyp >= v10`, the issue persisted. I decided to install Python 3.12 exactly.

To install and manage multiple versions of Python, I recommend using **pyenv**:

```sh
$ brew update && brew install pyenv
$ pyenv install 3.12
$ pyenv local 3.12
```

After installation, verify the Python version:

```sh
$ python -V
Python 3.12.8
```

With Python 3.12 installed, I was able to run `npm install` successfully without any issues.

---

### Additional Notes

1. If `npm install` still fails due to an incorrect Python binary version, try setting the Python binary path using the environment variable:
   ```sh
   NODE_GYP_FORCE_PYTHON=python npm install
   ```

2. If you continue to face issues, consider downgrading the Node.js version to v14 or v12 and retry.

3. Another solution found online is to install the alternative package `@mapbox/node-pre-gyp` to resolve the issue:
   ```sh
   npm install @mapbox/node-pre-gyp@^1 --save
   ```
   Although this did not work in my environment, it might be worth trying in yours.
