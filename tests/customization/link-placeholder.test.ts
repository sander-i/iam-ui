// SPDX-License-Identifier: MIT
// Copyright (c) 2026 sander

import { replaceExact } from '../../src/utils/link-placeholder'

type CheckFn = (name: string, actual: unknown, expected: unknown) => void

interface Case {
  name: string
  cur: string
  url: string
  placeholder: string
  want: string
}

/**
 * `replaceExact` 表驱动用例（由 model.test.ts 统一执行与汇总）。
 * 覆盖：JSON 数组命中/未命中/非字符串元素、单值、多行（缩进与 CRLF）、
 * 以及 `http://a.cn/cb` 与 `http://a.cn/cb2` 的前缀误伤场景。
 */
export function runLinkPlaceholderTests(check: CheckFn): void {
  const cases: Case[] = [
    // --- JSON 数组形态 ---
    {
      name: 'link: json array match',
      cur: '["http://a.cn/cb","http://b.cn/x"]',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: '["{A}","http://b.cn/x"]',
    },
    {
      name: 'link: json array no match keeps original bytes',
      cur: '  ["http://a.cn/cb2"]  ',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: '  ["http://a.cn/cb2"]  ',
    },
    {
      name: 'link: json array non-string element matched via String()',
      cur: '[123,"http://a.cn/cb"]',
      url: '123', placeholder: '{A}',
      want: '["{A}","http://a.cn/cb"]',
    },
    {
      name: 'link: json array non-string element untouched when no match',
      cur: '[123,true,null]',
      url: '999', placeholder: '{A}',
      want: '[123,true,null]',
    },
    {
      name: 'link: malformed json array falls back to line mode',
      cur: '[not json\nhttp://a.cn/cb',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: '[not json\n{A}',
    },

    // --- 单值 ---
    {
      name: 'link: plain single value match',
      cur: 'http://a.cn/cb',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: '{A}',
    },
    {
      name: 'link: plain single value with surrounding spaces',
      cur: '  http://a.cn/cb  ',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: '{A}',
    },

    // --- 多行文本（缩进 / CRLF） ---
    {
      name: 'link: multiline with indentation only replaces matching line',
      cur: 'http://a.cn/x\n    http://a.cn/cb\nhttp://a.cn/cb2',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: 'http://a.cn/x\n{A}\nhttp://a.cn/cb2',
    },
    {
      name: 'link: multiline CRLF other lines keep crlf',
      cur: 'http://a.cn/x\r\nhttp://a.cn/cb\r\nhttp://a.cn/y',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: 'http://a.cn/x\r\n{A}\nhttp://a.cn/y',
    },

    // --- 前缀误伤：完整相等的才替换 ---
    {
      name: 'link: prefix cb2 is not matched by cb',
      cur: 'http://a.cn/cb2',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: 'http://a.cn/cb2',
    },
    {
      name: 'link: prefix cb2 in json array is not matched by cb',
      cur: '["http://a.cn/cb2"]',
      url: 'http://a.cn/cb', placeholder: '{A}',
      want: '["http://a.cn/cb2"]',
    },
  ]

  for (const c of cases) {
    check(c.name, replaceExact(c.cur, c.url, c.placeholder), c.want)
  }
}
