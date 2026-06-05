const dayOffset = {
  今天: 0, 明天: 1, 后天: 2, 大后天: 3,
  昨天: -1, 前天: -2, 大前天: -3, 大大前天: -4,
};

const weekDayMap = {
  一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0,
};

function cnNumToInt(str) {
  const d = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  const exact = { ...d, 十: 10, 十一: 11, 十二: 12, 零: 0, 两: 2 };
  if (exact[str] !== undefined) return exact[str];
  let m = str.match(/^十(.)$/);
  if (m && d[m[1]]) return 10 + d[m[1]];
  m = str.match(/^(?:二?十|廿)([一二三四五六七八九])?$/);
  if (m) return 20 + (m[1] ? d[m[1]] : 0);
  m = str.match(/^三十([一二三四五六七八九])?$/);
  if (m) return 30 + (m[1] ? d[m[1]] : 0);
  return parseInt(str) || 0;
}

function periodOffset(period, hour) {
  if (period === '下午' && hour < 12) return hour + 12;
  if (period === '上午' && hour === 12) return 0;
  if (period === '晚上') return hour + 12;
  return hour;
}

/**
 * 解析中文自然语言日期
 * @param {string} text - 用户输入的文本
 * @returns {{ text: string, date: Date } | null}
 */
export function parseChineseDate(text) {
  const now = new Date();
  // 混合数字解析：先试 parseInt，失败则用中文数字
  const toNum = (s) => {
    if (!s) return 0;
    const n = parseInt(s);
    return isNaN(n) ? cnNumToInt(s) : n;
  };
  const CHN = '[一二两三四五六七八九十廿卅]+';
  const HOUR = `(\\d{1,2}|${CHN})`;
  const MIN = `(\\d{1,2}|${CHN})`;
  const patterns = [
    // 0. 仅时间段+时间（无日期前缀 → 默认今天）
    {
      regex: new RegExp(`^(下午|上午|晚上|中午)\\s*${HOUR}点(半|${MIN}分)?`),
      handler: (m) => {
        const d = new Date(now);
        let hour = periodOffset(m[1], toNum(m[2]));
        d.setHours(hour, m[3] === '半' ? 30 : (m[3] ? toNum(m[3]) : 0), 0, 0);
        return d;
      },
    },
    // 1. 相对日+具体时间: 今天/明天/后天/大后天/昨天/前天/大前天 下午3点
    {
      regex: new RegExp(`(今天|明天|后天|大后天|昨天|前天|大前天)\\s*(下午|上午|晚上|中午)?\\s*${HOUR}点(半|${MIN}分)?`),
      handler: (m) => {
        const d = new Date(now);
        d.setDate(d.getDate() + (dayOffset[m[1]] || 0));
        let hour = periodOffset(m[2], toNum(m[3]));
        d.setHours(hour, m[5] ? toNum(m[5]) : m[4] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    // 2. 下周X+时间: 下周一下午3点
    {
      regex: new RegExp(`(下周)([一二三四五六日天])\\s*(下午|上午|晚上|中午)?\\s*${HOUR}点(半|${MIN}分)?`),
      handler: (m) => {
        const targetDay = weekDayMap[m[2]];
        const d = new Date(now);
        let daysUntil = targetDay - d.getDay();
        if (daysUntil <= 0) daysUntil += 7;
        d.setDate(d.getDate() + daysUntil);
        let hour = periodOffset(m[3], toNum(m[4]) || 9);
        d.setHours(hour, m[6] ? toNum(m[6]) : m[5] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    // 3. 上周X+时间: 上周五下午2点
    {
      regex: new RegExp(`(上周)([一二三四五六日天])\\s*(下午|上午|晚上|中午)?\\s*${HOUR}点(半|${MIN}分)?`),
      handler: (m) => {
        const targetDay = weekDayMap[m[2]];
        const d = new Date(now);
        let daysUntil = targetDay - d.getDay();
        if (daysUntil >= 0) daysUntil -= 7;
        d.setDate(d.getDate() + daysUntil);
        let hour = periodOffset(m[3], toNum(m[4]) || 9);
        d.setHours(hour, m[6] ? toNum(m[6]) : m[5] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    // 4. 中文月日+时间: 5月30号下午3点
    {
      regex: new RegExp(`(\\d{1,2})月(\\d{1,2})[日号]\\s*(下午|上午|晚上|中午)?\\s*${HOUR}点(半|${MIN}分)?`),
      handler: (m) => {
        const d = new Date(now.getFullYear(), parseInt(m[1]) - 1, parseInt(m[2]));
        let hour = periodOffset(m[3], toNum(m[4]) || 0);
        d.setHours(hour, m[6] ? toNum(m[6]) : m[5] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/,
      handler: (m) => new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]), parseInt(m[4]), parseInt(m[5]), parseInt(m[6]) || 0),
    },
    {
      regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/,
      handler: (m) => new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]), parseInt(m[4]), parseInt(m[5]), parseInt(m[6]) || 0),
    },
    {
      regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\s*(下午|上午|晚上|中午)?\s*(\d{1,2}|[一二两三四五六七八九十]+)点(半|(\d{1,2}|[一二两三四五六七八九十]+)分)?/,
      handler: (m) => {
        const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        let hour = m[5] ? toNum(m[5]) : 0;
        if (m[4] === '下午' && hour < 12) hour += 12;
        if (m[4] === '上午' && hour === 12) hour = 0;
        if (m[4] === '晚上') hour += 12;
        d.setHours(hour, m[6] === '半' ? 30 : (m[6] ? toNum(m[6]) : 0), 0, 0);
        return d;
      },
    },
    {
      regex: new RegExp(`(\\d{4})[.\\-\\/](\\d{1,2})[.\\-\\/](\\d{1,2})(?:\\s*(下午|上午|晚上|中午)?\\s*${HOUR}点(半|${MIN}分)?)?`),
      handler: (m) => {
        const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        if (m[4]) {
          let hour = periodOffset(m[4], toNum(m[5]) || 9);
          d.setHours(hour, m[7] ? toNum(m[7]) : m[6] === '半' ? 30 : 0, 0, 0);
        } else {
          d.setHours(9, 0, 0, 0);
        }
        return d;
      },
    },
    {
      regex: /(\d{4})年(\d{1,2})月(\d{1,2})[日号]?\s*(下午|上午|晚上|中午)?\s*(\d{1,2}|[一二两三四五六七八九十]+)点(半|(\d{1,2}|[一二两三四五六七八九十]+)分)?/,
      handler: (m) => {
        const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        if (m[4]) {
          let hour = periodOffset(m[4], toNum(m[5]) || 9);
          d.setHours(hour, m[7] ? toNum(m[7]) : m[6] === '半' ? 30 : 0, 0, 0);
        } else {
          d.setHours(9, 0, 0, 0);
        }
        return d;
      },
    },
    {
      regex: /(\d+)天后/,
      handler: (m) => {
        const d = new Date(now);
        d.setDate(d.getDate() + parseInt(m[1]));
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(下下?(?:个)?月)\s*(\d{1,2}|[一二两三四五六七八九十廿卅]+)?[号日]?/,
      handler: (m) => {
        const d = new Date(now);
        const offset = m[1].startsWith('下下') ? 2 : 1;
        d.setMonth(d.getMonth() + offset);
        const day = m[2] ? cnNumToInt(m[2]) : 1;
        const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        d.setDate(Math.min(day, lastDay));
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(明年|后年)\s*(\d{1,2}|[一二两三四五六七八九十]+)?月?\s*(\d{1,2}|[一二两三四五六七八九十廿卅]+)?[号日]?/,
      handler: (m) => {
        const d = new Date(now);
        d.setFullYear(d.getFullYear() + (m[1] === '后年' ? 2 : 1));
        if (m[2]) d.setMonth(cnNumToInt(m[2]) - 1);
        if (m[3]) {
          const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
          d.setDate(Math.min(cnNumToInt(m[3]), lastDay));
        } else if (m[2]) {
          d.setDate(1);
        }
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(上个?月)\s*(\d{1,2}|[一二两三四五六七八九十廿卅]+)?[号日]?/,
      handler: (m) => {
        const d = new Date(now);
        d.setMonth(d.getMonth() - 1);
        const day = m[2] ? cnNumToInt(m[2]) : 1;
        const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        d.setDate(Math.min(day, lastDay));
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(\d{1,2}|[一二两三四五六七八九十]+?)个?月后/,
      handler: (m) => {
        const d = new Date(now);
        const n = m[1] ? cnNumToInt(m[1]) : 1;
        d.setMonth(d.getMonth() + n);
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(\d{1,2})月(\d{1,2})[日号]/,
      handler: (m) => new Date(now.getFullYear(), parseInt(m[1]) - 1, parseInt(m[2]), 9, 0, 0),
    },
    {
      regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/,
      handler: (m) => new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]), 9, 0, 0),
    },
    {
      regex: /(今天|明天|后天|大后天|昨天|前天|大前天)/,
      handler: (m) => {
        const d = new Date(now);
        d.setDate(d.getDate() + (dayOffset[m[1]] || 0));
        d.setHours(9, 0, 0, 0);
        return d;
      },
    },
  ];
  for (const p of patterns) {
    const match = text.match(p.regex);
    if (match) {
      return { text: match[0], date: p.handler(match) };
    }
  }
  return null;
}

/**
 * 格式化日期为 ISO 字符串 (yyyy-MM-ddTHH:mm:ss)
 */
export function formatDateTime(date) {
  if (!date) return null;
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * 日期格式化为本地显示
 */
export function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN');
}

/**
 * 获取指定日期所在周的周一
 */
export function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * 获取指定日期所在周的周日
 */
export function getWeekEnd(date) {
  const d = getWeekStart(date);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * 获取日期所在月的第一天
 */
export function getMonthStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0);
}

/**
 * 获取日期所在月的最后一天
 */
export function getMonthEnd(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
}

/**
 * 判断两个日期是否为同一天
 */
export function isSameDay(d1, d2) {
  return d1.getFullYear() === d2.getFullYear()
    && d1.getMonth() === d2.getMonth()
    && d1.getDate() === d2.getDate();
}

/**
 * 格式化日期为 YYYY-MM-DD
 */
export function toDateStr(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
