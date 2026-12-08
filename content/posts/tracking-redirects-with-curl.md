---
title: Tracking Redirects With Curl
date: '2020-10-09T10:29:23+00:00'
authors:
  - ngoclb
images:
  - 2020/10/web--curl--track_redirects_curl.png
categories:
  - Tutorial
tags:
  - cli
  - curl
  - redirect
source: https://www.chrislatta.org/articles/web/curl/track-redirects-curl-command-line
slug: tracking-redirects-with-curl
---
# Redirect target and destination

Somewhere someone&#8217;s complaining about a redirecting URL that&#8217;s not going where it&#8217;s supposed to. Or maybe the URL is hopping too many times and it&#8217;s affecting SEO. Using [cURL][1] on the command line is a quick and clear way to see where a URL is redirecting to and how it&#8217;s getting there.
<!--more-->
In the example below, the target is the URL to be redirected and the destination is where we want the user to end up.

| Target                                       | Destination                            |
| -------------------------------------------- | -------------------------------------- |
| <http://test.chrislatta.org/myredirect.html> | <http://test.chrislatta.org/lost.html> |

When viewing this in the web browser we don&#8217;t see a problem, the target redirects to the destination. But we request the target URL with cURL, we&#8217;ll see there are several extra redirects between the two.

## Follow the redirects with cURL

We&#8217;ll use the following cURL command and options to get each step of our redirects.

```bash
curl -s -L -D - http://test.chrislatta.org/myredirect.html -o /dev/null -w '%{url_effective}'
```

Let&#8217;s break down what this is doing:

| curl         | -s          | -L               | -D &#8211;        | <http://test.chrislatta.org/myredirect.html> | -o /dev/null             | -w &#8216;%{url_effective}&#8217; |
| ------------ | ----------- | ---------------- | ----------------- | -------------------------------------------- | ------------------------ | --------------------------------- |
| command name | Silent mode | Follow redirects | Dump headers here | URL                                          | remove extra stdout info | final destination                 |

## The output

When we run the command on our target and destination, this is what we see.

```bash
$ curl -sLD - http://test.chrislatta.org/myredirect.html -o /dev/null -w '%{url_effective}'
HTTP/1.1 301 Moved Permanently
Content-Type: text/html; charset=iso-8859-1
Content-Length: 244
Connection: keep-alive
Location: http://test.chrislatta.org/hop1.html

HTTP/1.1 301 Moved Permanently
Content-Type: text/html; charset=iso-8859-1
Content-Length: 244
Connection: keep-alive
Location: http://test.chrislatta.org/hop2.html

HTTP/1.1 301 Moved Permanently
Content-Type: text/html; charset=iso-8859-1
Content-Length: 244
Connection: keep-alive
Location: http://test.chrislatta.org/lost.html

HTTP/1.1 200 OK
Content-Type: text/html
Content-Length: 287
Connection: keep-alive
Host-Header: 192fc2e7e50945beb8231a492d6a8024
Accept-Ranges: bytes
```

This output shows that that there are three redirects, or &#8220;hops&#8221;, occurring:

  1. <http://test.chrislatta.org/hop1.html>
  2. <http://test.chrislatta.org/hop2.html>
  3. <http://test.chrislatta.org/lost.html>

So even though the target is ultimately redirecting to the intended destination, there are two extra hops that need to be eliminated. We want to remove these for both SEO purposes and also just in the interest of keeping the system configuration clean.

## Correcting the extra hops

In this case, a search through the Apache configuration or .htaccess file for mod&#95;rewrite rules related to the undesirable redirects will lead us to the source of the problem.

```bash
$ grep -e '/hop1.html' -e '/hop2.html' -e '' .htaccess
RewriteRule ^myredirect\.html$ /hop1.html [R=301]
RewriteRule ^hop1\.html$ /hop2.html [NC,R=301]
RewriteRule ^hop2\.html$ /lost.html [NC,R=301]
```

Remove all of these and replace it with a single rule the redirects or target to the destination.

```bash
RewriteRule ^myredirect\.html$ /lost.html [R=301]
```

 [1]: https://curl.haxx.se
