---
title: Flexbox Cheat Sheet
aliases:
  - flexbox-cheat-sheet-luke-duncan
date: '2016-11-02T02:37:32+00:00'
authors:
  - Luke Duncan
images:
  - 2016/09/902-css.jpg
categories:
  - Code Snippets
tags:
  - css
  - flexbox
source: http://www.lukeduncan.me/flexbox-cheat-sheet/
slug: flexbox-cheat-sheet
---
In order to use flexbox, you must create a flex container in which your content will live within. It's as easy as creating a class, and setting the property to `display: flex` or `display: -webkit-flex;` in ~~Safari~~ DevTools.
<!--more-->
## Setting up a flex container

```css
.flex-container {
  display: flex;
  display: -webkit-flex;
}
```

## Items in a row

```css
.flex-container {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
}
```

## Items in a column

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: column;
  -webkit-flex-direction: column;
}
```

## Items in a reversed row

```css
.flex-container {
  display: flex;
  display: -webkit-flex;
  flex-direction: row-reverse;
  -webkit-flex-direction: row-reverse;
}
```

## Items in a reversed column

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: column-reverse;
  -webkit-flex-direction: column-reverse;
}
```

## No wrap items within a row

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  flex-wrap: nowrap;
}
```

## Wrap items within a row

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  flex-wrap: wrap;
}
```

## Reverse wrap items within a row

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  flex-wrap: wrap-reverse;
}
```

## Align items in the row to the left

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  justify-content: flex-start;
}
```

## Align items in row to the right

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  justify-content: flex-end;
}
```

## Align items in row to the center

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  justify-content: center;
}
```

## Have items fill entire row with space between

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  justify-content: space-between;
}
```

## Align row at the top

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  align-items: flex-start;
}
```

## Align row at the bottom

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  align-items: flex-end;
}
```

## Align row in the middle

```css
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  align-items: center;
}
```

## Choose the order of items

```scss
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  align-items: center;
    .item {
      .one {
        order: -1; // change 1 to -1 (by ngoclb)
    }
}
```

Inspect this element and check the order of the elements. Note the first element (RED) is actually the third in the DOM.

{{< raw-html >}}
<style type="text/css">
.flexcontainer {
  display: flex;
  display: -webkit-flex;
  flex-direction: row;
  -webkit-flex-direction: row;
  justify-content: center;
}
.flexcontainer .item { width: 80px; height: 80px; margin: 0 10px; }
.flexcontainer .item.one { order: -1 }
.flexcontainer .item.red { background: red }
.flexcontainer .item.green { background: green }
.flexcontainer .item.blue { background: blue }
</style>
<div class="flexcontainer my-4">
  <div class="item blue"></div>
  <div class="item green"></div>
  <div class="item one red"></div>
</div>
{{< /raw-html >}}

## But wait...there's more.

This flexbox cheat sheet gives you an idea and shows you the different ways flexbox can be used. There are several more properties including alignging content in stretch fashion, align an item individually in which flexbox can perform and much more.
