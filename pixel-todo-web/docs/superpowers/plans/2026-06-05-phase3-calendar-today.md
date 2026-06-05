# Phase 3: 日历视图 + 今日视图 — 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为像素待办 App 添加日历视图（月视图 + 周视图）和今日视图，三者在同一页面通过 Tab 切换，支持拖拽改期、右键菜单、日期详情弹窗。

**Architecture:** CalendarView.vue 作为主容器管理 Tab 状态和导航日期，三个子组件（TodayTab / MonthView / WeekView）各自渲染对应视图，共享 DayDetailDialog 弹窗。拖拽使用 HTML5 Drag and Drop API。后端新增 `/api/todo/calendar` 接口按日期范围查询待办。

**Tech Stack:** Vue 2.7 + Element UI + Vuex + Vue Router, Spring Boot 2.7 + MyBatis-Plus + Oracle

---

### Task 1: 后端 — 新增日历查询接口

**Files:**
- Modify: `pixel-todo-backend/src/main/java/com/pixel/todo/controller/TodoController.java`
- Modify: `pixel-todo-backend/src/main/java/com/pixel/todo/service/TodoService.java`

**Design:** 复用 MyBatis-Plus LambdaQueryWrapper，不需要修改 Mapper 接口。按日期范围查询 `dueDate BETWEEN startDate AND endDate`。

- [ ] **Step 1: TodoService 新增 findByDateRange 方法**

在 `TodoService.java` 的 `findUpcoming` 方法后添加：

```java
public List<Todo> findByDateRange(String userId, String startDate, String endDate) {
    LocalDateTime start = LocalDateTime.parse(startDate);
    LocalDateTime end = LocalDateTime.parse(endDate);
    List<Todo> todos = todoMapper.selectList(new LambdaQueryWrapper<Todo>()
            .eq(Todo::getUserId, userId)
            .eq(Todo::getIsDeleted, 0)
            .isNotNull(Todo::getDueDate)
            .ge(Todo::getDueDate, start)
            .le(Todo::getDueDate, end)
            .orderByAsc(Todo::getDueDate));
    enrichWithTags(todos);
    return todos;
}
```

- [ ] **Step 2: TodoController 新增 /calendar 端点**

在 `TodoController.java` 的 `upcoming()` 方法后添加：

```java
@PostMapping("/calendar")
public ApiResponse<List<Todo>> calendar(
        @RequestParam String startDate,
        @RequestParam String endDate) {
    String userId = getCurrentUserId();
    return ApiResponse.success(todoService.findByDateRange(userId, startDate, endDate));
}
```

- [ ] **Step 3: 编译验证**

```bash
cd pixel-todo-backend && mvn clean package -DskipTests -pl . -am 2>&1 | tail -20
```
Expected: BUILD SUCCESS

- [ ] **Step 4: Commit**

```bash
git add pixel-todo-backend/
git commit -m "feat: add /api/todo/calendar endpoint for date-range query"
```

---

### Task 2: 前端 — 提取日期解析工具函数

**Files:**
- Create: `pixel-todo-web/src/utils/dateParser.js`
- Modify: `pixel-todo-web/src/views/TodoList.vue`

**Design:** 将 `parseChineseDate`、`cnNumToInt` 从 TodoList.vue 提取到独立工具文件，日历组件复用。

- [ ] **Step 1: 创建 src/utils/dateParser.js**

```javascript
const cnNumMap = {
  一: 1, 二: 2, 三: 3, 四: 4, 五: 5,
  六: 6, 七: 7, 八: 8, 九: 9, 十: 10,
  十一: 11, 十二: 12, 零: 0, 两: 2,
};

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
  const patterns = [
    {
      regex: /(今天|明天|后天|大后天|昨天|前天|大前天)\s*(下午|上午|晚上|中午)?\s*(\d{1,2})点(半|(\d{1,2})分)?/,
      handler: (m) => {
        const d = new Date(now);
        d.setDate(d.getDate() + (dayOffset[m[1]] || 0));
        let hour = periodOffset(m[2], parseInt(m[3]));
        d.setHours(hour, m[5] ? parseInt(m[5]) : m[4] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(下周)([一二三四五六日天])\s*(下午|上午|晚上|中午)?\s*(\d{1,2})点(半|(\d{1,2})分)?/,
      handler: (m) => {
        const targetDay = weekDayMap[m[2]];
        const d = new Date(now);
        let daysUntil = targetDay - d.getDay();
        if (daysUntil <= 0) daysUntil += 7;
        d.setDate(d.getDate() + daysUntil);
        let hour = periodOffset(m[3], parseInt(m[4]) || 9);
        d.setHours(hour, m[6] ? parseInt(m[6]) : m[5] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(上周)([一二三四五六日天])\s*(下午|上午|晚上|中午)?\s*(\d{1,2})点(半|(\d{1,2})分)?/,
      handler: (m) => {
        const targetDay = weekDayMap[m[2]];
        const d = new Date(now);
        let daysUntil = targetDay - d.getDay();
        if (daysUntil >= 0) daysUntil -= 7;
        d.setDate(d.getDate() + daysUntil);
        let hour = periodOffset(m[3], parseInt(m[4]) || 9);
        d.setHours(hour, m[6] ? parseInt(m[6]) : m[5] === '半' ? 30 : 0, 0, 0);
        return d;
      },
    },
    {
      regex: /(\d{1,2})月(\d{1,2})[日号]\s*(下午|上午|晚上|中午)?\s*(\d{1,2})点(半|(\d{1,2})分)?/,
      handler: (m) => {
        const d = new Date(now.getFullYear(), parseInt(m[1]) - 1, parseInt(m[2]));
        let hour = periodOffset(m[3], parseInt(m[4]) || 0);
        d.setHours(hour, m[6] ? parseInt(m[6]) : m[5] === '半' ? 30 : 0, 0, 0);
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
      regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\s*(下午|上午|晚上|中午)?\s*(\d{1,2}|[一二两三四五六七八九十])点(半|(\d{1,2}|[一二两三四五六七八九十])分)?/,
      handler: (m) => {
        const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        let hour = m[5] ? cnNumToInt(m[5]) : 0;
        if (m[4] === '下午' && hour < 12) hour += 12;
        if (m[4] === '上午' && hour === 12) hour = 0;
        if (m[4] === '晚上') hour += 12;
        d.setHours(hour, m[6] === '半' ? 30 : (m[6] ? cnNumToInt(m[6]) : 0), 0, 0);
        return d;
      },
    },
    {
      regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})(?:\s*(下午|上午|晚上|中午)?\s*(\d{1,2})点(半|(\d{1,2})分)?)?/,
      handler: (m) => {
        const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        if (m[4]) {
          let hour = periodOffset(m[4], parseInt(m[5]) || 9);
          d.setHours(hour, m[7] ? parseInt(m[7]) : m[6] === '半' ? 30 : 0, 0, 0);
        } else {
          d.setHours(9, 0, 0, 0);
        }
        return d;
      },
    },
    {
      regex: /(\d{4})年(\d{1,2})月(\d{1,2})[日号]?\s*(下午|上午|晚上|中午)?\s*(\d{1,2})点(半|(\d{1,2})分)?/,
      handler: (m) => {
        const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
        if (m[4]) {
          let hour = periodOffset(m[4], parseInt(m[5]) || 9);
          d.setHours(hour, m[7] ? parseInt(m[7]) : m[6] === '半' ? 30 : 0, 0, 0);
        } else {
          d.setHours(9, 0, 0, 0);
        }
        return d;
      },
    },
    { regex: /(\d+)天后/, handler: (m) => { const d = new Date(now); d.setDate(d.getDate() + parseInt(m[1])); d.setHours(9, 0, 0, 0); return d; } },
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
        } else if (m[2]) { d.setDate(1); }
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
```

- [ ] **Step 2: 修改 TodoList.vue — 用 import 替代内联方法**

在 TodoList.vue 的 `<script>` 顶部添加：
```javascript
import { parseChineseDate, formatDateTime, formatDate } from '../utils/dateParser';
```

删除 TodoList.vue 中的 `cnNumToInt()` 方法（第 630-644 行），保留其他已有的同名方法内的 `parseChineseDate` → 替换为 import 进来的版本。

实际上，更安全的做法是仅替换 `<script>` 中的 import 和使用，保持 `parseChineseDate` 内联但改为调用 import 的版本。

**具体修改：**

在 `<script>` 标签内 import 后添加：
```javascript
import { parseChineseDate as parseDate } from '../utils/dateParser';
```

然后修改 `onTitleInput()` 方法中：
```javascript
const parsed = this.parseChineseDate(text);
// 改为
const parsed = parseDate(text);
```

删除 `cnNumToInt()` 方法（第 630-644 行）和 `parseChineseDate()` 方法（第 645-980 行）。

将 `formatDateTime` 方法（第 1231-1235 行）改为：
```javascript
formatDateTime(date) {
  return formatDateTime(date);
},
```
并确保 import 中有 `formatDateTime`。

`formatDate` 方法同理（第 1226-1230 行），改为：
```javascript
formatDate(dateStr) {
  return formatDate(dateStr);
},
```

- [ ] **Step 3: Commit**

```bash
git add pixel-todo-web/src/utils/dateParser.js pixel-todo-web/src/views/TodoList.vue
git commit -m "refactor: extract date parser to shared utility"
```

---

### Task 3: 前端 — API 层新增 calendar 方法

**Files:**
- Modify: `pixel-todo-web/src/api/index.js`

- [ ] **Step 1: 在 todoApi 中添加 calendar 方法**

在 `todoApi` 对象的 `upcoming()` 后添加：

```javascript
calendar(startDate, endDate) {
  return axiosInstance.post('/todo/calendar', null, {
    params: { startDate, endDate }
  });
},
```

完整位置在 `api/index.js` 第 107-109 行之后：
```javascript
  upcoming() {
    return axiosInstance.post('/todo/upcoming');
  },
  calendar(startDate, endDate) {
    return axiosInstance.post('/todo/calendar', null, {
      params: { startDate, endDate }
    });
  },
```

- [ ] **Step 2: Commit**

```bash
git add pixel-todo-web/src/api/index.js
git commit -m "feat: add calendar API method to todoApi"
```

---

### Task 4: 前端 — DayDetailDialog 共用弹窗组件

**Files:**
- Create: `pixel-todo-web/src/views/calendar/DayDetailDialog.vue`

**Design:** 点击日期后弹出的详情弹窗。显示该日期待办列表、支持快速创建、内联完成/编辑/删除。复用 `parseChineseDate` 进行智能识别。

- [ ] **Step 1: 创建 DayDetailDialog.vue**

```vue
<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="visible"
    width="520px"
    :close-on-click-modal="false"
    @close="$emit('close')"
  >
    <!-- 待办列表 -->
    <div class="day-todos">
      <div v-if="todos.length === 0" class="day-empty">
        <p>📭 这一天还没有待办</p>
      </div>
      <div
        v-for="todo in todos"
        :key="todo.id"
        class="day-todo-item"
        :class="{ completed: todo.isCompleted === 1 }"
      >
        <span
          class="priority-bar"
          :style="{ background: getPriorityColor(todo.priority) }"
        ></span>
        <el-checkbox
          :value="todo.isCompleted === 1"
          @change="toggleTodo(todo)"
          class="todo-check"
        ></el-checkbox>
        <span class="todo-title">{{ todo.title }}</span>
        <span class="todo-actions">
          <el-button type="text" size="mini" icon="el-icon-edit" @click="$emit('edit', todo)"></el-button>
          <el-button type="text" size="mini" icon="el-icon-delete" @click="$emit('delete', todo)"></el-button>
        </span>
      </div>
    </div>

    <!-- 快速创建 -->
    <div class="day-create">
      <div class="create-row">
        <el-input
          v-model="newTitle"
          placeholder="快速添加待办（支持智能识别：明天下午3点开会）"
          @input="onTitleInput"
          @keyup.enter.native="createTodo"
          size="small"
        ></el-input>
        <el-button type="primary" size="small" @click="createTodo" :disabled="!newTitle.trim()">
          添加
        </el-button>
      </div>
      <div class="create-options">
        <el-select v-model="newPriority" size="mini" style="width:80px">
          <el-option label="低" :value="1"></el-option>
          <el-option label="中" :value="2"></el-option>
          <el-option label="高" :value="3"></el-option>
        </el-select>
        <el-select
          v-model="newCategoryId"
          size="mini"
          placeholder="分组"
          clearable
          style="width:120px"
        >
          <el-option
            v-for="cat in categories"
            :key="cat.id"
            :label="cat.name"
            :value="cat.id"
          ></el-option>
        </el-select>
        <el-date-picker
          v-model="newDueDate"
          size="mini"
          type="datetime"
          placeholder="截止日期"
          style="width:180px"
        ></el-date-picker>
      </div>
      <p v-if="dateHint" class="date-hint">📅 已识别：{{ dateHint }}</p>
    </div>

    <div slot="footer">
      <el-button @click="$emit('close')">关闭</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { mapState } from 'vuex';
import { parseChineseDate, formatDateTime } from '../../utils/dateParser';

const PRIORITY_COLORS = { 1: '#5bc87a', 2: '#e8a040', 3: '#f06060' };

export default {
  name: 'DayDetailDialog',
  props: {
    visible: Boolean,
    date: Date,
    todos: { type: Array, default: () => [] },
  },
  data() {
    return {
      newTitle: '',
      newPriority: 2,
      newCategoryId: null,
      newDueDate: null,
      dateHint: '',
    };
  },
  computed: {
    ...mapState(['categories']),
    dialogTitle() {
      if (!this.date) return '';
      const d = this.date;
      const weekNames = ['日', '一', '二', '三', '四', '五', '六'];
      return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${weekNames[d.getDay()]}`;
    },
  },
  watch: {
    visible(val) {
      if (val) {
        this.newTitle = '';
        this.newPriority = 2;
        this.newCategoryId = null;
        this.newDueDate = this.date ? new Date(this.date) : null;
        this.dateHint = '';
      }
    },
  },
  methods: {
    getPriorityColor(p) { return PRIORITY_COLORS[p] || '#e8a040'; },
    onTitleInput() {
      const text = this.newTitle;
      if (!text || text.length < 2) { this.dateHint = ''; return; }
      const parsed = parseChineseDate(text);
      if (parsed) {
        this.newDueDate = parsed.date;
        this.dateHint = parsed.text;
      } else {
        this.dateHint = '';
      }
    },
    createTodo() {
      if (!this.newTitle.trim()) return;
      const data = {
        userId: this.$store.state.user.id,
        title: this.newTitle.trim(),
        priority: this.newPriority,
        categoryId: this.newCategoryId || null,
        dueDate: this.newDueDate ? formatDateTime(this.newDueDate) : null,
      };
      this.$emit('create', data);
      this.newTitle = '';
      this.dateHint = '';
    },
    toggleTodo(todo) {
      this.$emit('toggle', todo);
    },
  },
};
</script>

<style scoped>
.day-todos { max-height: 260px; overflow-y: auto; margin-bottom: 16px; }
.day-empty { text-align: center; padding: 24px; color: #aaa; font-family: 'Courier New', monospace; }
.day-todo-item {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 8px; border-bottom: 1px solid #f0e8d8;
}
.day-todo-item.completed .todo-title { text-decoration: line-through; color: #aaa; }
.priority-bar { width: 6px; height: 18px; flex-shrink: 0; }
.todo-check { margin: 0; }
.todo-title { flex: 1; font-weight: bold; font-size: 14px; color: #333; }
.todo-actions { flex-shrink: 0; display: flex; gap: 2px; }
.day-create { border-top: 2px solid #e8e0d8; padding-top: 12px; }
.create-row { display: flex; gap: 8px; }
.create-row .el-input { flex: 1; }
.create-options { display: flex; gap: 8px; margin-top: 8px; }
.date-hint { margin: 6px 0 0; font-size: 12px; color: #667eea; font-weight: bold; font-family: 'Courier New', monospace; }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add pixel-todo-web/src/views/calendar/DayDetailDialog.vue
git commit -m "feat: add DayDetailDialog shared component"
```

---

### Task 5: 前端 — MonthView 月视图组件

**Files:**
- Create: `pixel-todo-web/src/views/calendar/MonthView.vue`

**Design:** 标准月历 7×6 网格，格子显示日期 + 待办数量角标。点击格子触发 dayClick 事件。支持拖拽改期（dragstart/dragover/drop on date cells）。

- [ ] **Step 1: 创建 MonthView.vue**

```vue
<template>
  <div class="month-view">
    <!-- 星期标题行 -->
    <div class="weekday-row">
      <span v-for="w in weekLabels" :key="w" class="weekday-cell">{{ w }}</span>
    </div>
    <!-- 日期网格 -->
    <div class="month-grid">
      <div
        v-for="(cell, idx) in cells"
        :key="idx"
        :class="getCellClass(cell)"
        @click="$emit('dayClick', cell.date)"
        @dragover.prevent="onDragOver"
        @drop="onDrop($event, cell)"
      >
        <span class="cell-date">{{ cell.day }}</span>
        <span v-if="cell.count > 0" class="cell-badge">
          {{ cell.count }}
        </span>
      </div>
    </div>
  </div>
</template>

<script>
import { getMonthStart, getMonthEnd, isSameDay, toDateStr } from '../../utils/dateParser';

export default {
  name: 'MonthView',
  props: {
    currentDate: { type: Date, required: true },
    todos: { type: Array, default: () => [] },
  },
  data() {
    return {
      weekLabels: ['日', '一', '二', '三', '四', '五', '六'],
    };
  },
  computed: {
    cells() {
      const year = this.currentDate.getFullYear();
      const month = this.currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const startDayOfWeek = firstDay.getDay(); // 0=Sun
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const today = new Date();
      const cells = [];

      // 上个月的填充
      const prevMonthDays = new Date(year, month, 0).getDate();
      for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const d = new Date(year, month - 1, prevMonthDays - i);
        cells.push({ date: d, day: prevMonthDays - i, isOtherMonth: true, isToday: false, count: 0 });
      }

      // 本月
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month, day);
        cells.push({ date: d, day, isOtherMonth: false, isToday: isSameDay(d, today), count: 0 });
      }

      // 下个月填充
      const remaining = 42 - cells.length;
      for (let i = 1; i <= remaining; i++) {
        const d = new Date(year, month + 1, i);
        cells.push({ date: d, day: i, isOtherMonth: true, isToday: false, count: 0 });
      }

      // 计算每个格子的待办数量
      for (const cell of cells) {
        const ds = toDateStr(cell.date);
        cell.count = this.todos.filter(t => {
          if (!t.dueDate) return false;
          return (String(t.dueDate).slice(0, 10) === ds);
        }).length;
      }

      return cells;
    },
  },
  methods: {
    getCellClass(cell) {
      return {
        'month-cell': true,
        'other-month': cell.isOtherMonth,
        today: cell.isToday,
      };
    },
    onDragOver(e) {
      e.dataTransfer.dropEffect = 'move';
    },
    onDrop(e, cell) {
      const todoId = e.dataTransfer.getData('text/todoId');
      if (todoId && !cell.isOtherMonth) {
        this.$emit('dropTodo', { todoId, date: cell.date });
      }
    },
  },
};
</script>

<style scoped>
.month-view {
  background: #fffef9;
  border: 3px solid #d8d0c8;
  box-shadow: 4px 4px 0 #c0b898;
}
.weekday-row {
  display: grid; grid-template-columns: repeat(7, 1fr);
  border-bottom: 3px solid #d8d0c8;
}
.weekday-cell {
  text-align: center; padding: 10px 4px;
  font-weight: bold; font-family: 'Courier New', monospace;
  color: #5b4ae0; font-size: 14px;
  border-right: 1px solid #f0e8d8;
}
.weekday-cell:last-child { border-right: none; }
.month-grid {
  display: grid; grid-template-columns: repeat(7, 1fr);
}
.month-cell {
  min-height: 72px; padding: 6px; cursor: pointer;
  border-right: 1px solid #f0e8d8; border-bottom: 1px solid #f0e8d8;
  position: relative; transition: background 0.1s;
}
.month-cell:nth-child(7n) { border-right: none; }
.month-cell:hover { background: #f5f0ff; }
.month-cell.other-month { background: #fafaf5; }
.month-cell.other-month .cell-date { color: #ccc; }
.month-cell.today {
  background: #f5f5ff;
  box-shadow: inset 0 0 0 2px #667eea;
}
.cell-date {
  font-weight: bold; font-size: 15px; color: #333;
  font-family: 'Courier New', monospace;
}
.month-cell.today .cell-date { color: #667eea; }
.cell-badge {
  position: absolute; top: 4px; right: 4px;
  background: #667eea; color: #fff;
  font-size: 11px; font-weight: bold;
  font-family: 'Courier New', monospace;
  min-width: 20px; height: 20px;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid #4a5ec8;
  padding: 0 4px;
}
</style>
```

- [ ] **Step 2: Commit**

```bash
git add pixel-todo-web/src/views/calendar/MonthView.vue
git commit -m "feat: add MonthView calendar grid component"
```

---

### Task 6: 前端 — WeekView 周视图组件

**Files:**
- Create: `pixel-todo-web/src/views/calendar/WeekView.vue`

**Design:** 7 列布局（周一~周日），每列显示待办卡片。支持列间拖拽改期。

- [ ] **Step 1: 创建 WeekView.vue**

```vue
<template>
  <div class="week-view">
    <div class="week-columns">
      <div
        v-for="col in columns"
        :key="col.dateStr"
        :class="['week-col', { 'col-today': col.isToday }]"
        @dragover.prevent="onDragOver"
        @drop="onDrop($event, col.date)"
        @click="$emit('dayClick', col.date)"
      >
        <div class="col-header">
          <span class="col-day-name">{{ col.dayName }}</span>
          <span class="col-day-num">{{ col.dayNum }}</span>
        </div>
        <div class="col-body">
          <div
            v-for="todo in col.todos"
            :key="todo.id"
            :class="['week-todo-card', getPriorityClass(todo.priority)]"
            draggable="true"
            @dragstart="onDragStart($event, todo)"
            @contextmenu.prevent="onContextMenu($event, todo)"
          >
            <span class="card-bar"></span>
            <span class="card-title">{{ todo.title }}</span>
            <span v-if="todo.isCompleted === 1" class="card-done">✓</span>
          </div>
          <div v-if="col.todos.length === 0" class="col-empty">-</div>
        </div>
      </div>
    </div>

    <!-- 右键菜单 -->
    <transition name="menu-fade">
      <div v-if="ctxVisible" class="ctx-menu" :style="ctxStyle">
        <div class="ctx-item" @click="ctxToggle">标记{{ ctxTodo && ctxTodo.isCompleted === 1 ? '未' : '' }}完成</div>
        <div class="ctx-item" @click="ctxEdit">编辑</div>
        <div class="ctx-item danger" @click="ctxDelete">删除</div>
      </div>
    </transition>
  </div>
</template>

<script>
import { getWeekStart, getWeekEnd, isSameDay, toDateStr } from '../../utils/dateParser';

export default {
  name: 'WeekView',
  props: {
    currentDate: { type: Date, required: true },
    todos: { type: Array, default: () => [] },
  },
  data() {
    return {
      ctxVisible: false,
      ctxX: 0,
      ctxY: 0,
      ctxTodo: null,
    };
  },
  computed: {
    columns() {
      const start = getWeekStart(this.currentDate);
      const today = new Date();
      const weekNames = ['一', '二', '三', '四', '五', '六', '日'];
      const cols = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        const ds = toDateStr(d);
        cols.push({
          date: d,
          dateStr: ds,
          dayName: '周' + weekNames[i],
          dayNum: `${d.getMonth() + 1}/${d.getDate()}`,
          isToday: isSameDay(d, today),
          todos: this.todos.filter(t => {
            if (!t.dueDate) return false;
            return String(t.dueDate).slice(0, 10) === ds;
          }),
        });
      }
      return cols;
    },
    ctxStyle() {
      return { position: 'fixed', left: this.ctxX + 'px', top: this.ctxY + 'px', zIndex: 3000 };
    },
  },
  mounted() {
    document.addEventListener('click', this.closeCtx);
  },
  beforeDestroy() {
    document.removeEventListener('click', this.closeCtx);
  },
  methods: {
    getPriorityClass(p) {
      return { 'pri-low': p === 1, 'pri-mid': p === 2, 'pri-high': p === 3 };
    },
    onDragStart(e, todo) {
      e.dataTransfer.setData('text/todoId', todo.id);
      e.dataTransfer.effectAllowed = 'move';
    },
    onDragOver(e) {
      e.dataTransfer.dropEffect = 'move';
    },
    onDrop(e, date) {
      const todoId = e.dataTransfer.getData('text/todoId');
      if (todoId) {
        this.$emit('dropTodo', { todoId, date });
      }
    },
    onContextMenu(e, todo) {
      this.ctxX = e.clientX;
      this.ctxY = e.clientY;
      this.ctxTodo = todo;
      this.ctxVisible = true;
    },
    closeCtx() { this.ctxVisible = false; },
    ctxToggle() {
      this.$emit('toggle', this.ctxTodo);
      this.ctxVisible = false;
    },
    ctxEdit() {
      this.$emit('edit', this.ctxTodo);
      this.ctxVisible = false;
    },
    ctxDelete() {
      this.$emit('delete', this.ctxTodo);
      this.ctxVisible = false;
    },
  },
};
</script>

<style scoped>
.week-view {
  background: #fffef9;
  border: 3px solid #d8d0c8;
  box-shadow: 4px 4px 0 #c0b898;
}
.week-columns { display: flex; min-height: 400px; }
.week-col {
  flex: 1; border-right: 1px solid #f0e8d8;
  cursor: pointer; display: flex; flex-direction: column;
}
.week-col:last-child { border-right: none; }
.week-col.col-today { background: #f5f5ff; }
.col-header {
  text-align: center; padding: 10px 4px;
  border-bottom: 3px solid #d8d0c8;
  font-family: 'Courier New', monospace;
}
.col-day-name { display: block; font-size: 13px; color: #5b4ae0; font-weight: bold; }
.col-day-num { display: block; font-size: 11px; color: #999; margin-top: 2px; }
.col-today .col-header { background: #667eea; }
.col-today .col-day-name,
.col-today .col-day-num { color: #fff; }
.col-body { flex: 1; padding: 6px; overflow-y: auto; }
.col-empty { text-align: center; color: #ddd; padding: 12px; font-family: 'Courier New', monospace; }
.week-todo-card {
  display: flex; align-items: center; gap: 6px;
  padding: 6px 8px; margin-bottom: 4px;
  background: #fff; border: 2px solid #e8e0d8;
  cursor: grab; font-size: 12px;
  transition: transform 0.1s;
}
.week-todo-card:active { cursor: grabbing; }
.week-todo-card:hover { transform: translate(-1px, -1px); box-shadow: 2px 2px 0 #d0c8b8; }
.week-todo-card.pri-low { border-left: 4px solid #5bc87a; }
.week-todo-card.pri-mid { border-left: 4px solid #e8a040; }
.week-todo-card.pri-high { border-left: 4px solid #f06060; }
.card-title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #333; }
.card-done { color: #5bc87a; font-weight: bold; flex-shrink: 0; }
.ctx-menu {
  background: #fffef9; border: 3px solid #d0c8b8;
  box-shadow: 4px 4px 0 #c0b898; min-width: 120px; padding: 4px 0;
}
.ctx-item {
  padding: 8px 16px; cursor: pointer; font-family: 'Courier New', monospace;
  font-size: 13px; font-weight: bold; color: #555;
}
.ctx-item:hover { background: #f0f0ff; color: #5b4ae0; }
.ctx-item.danger:hover { background: #fff0f0; color: #f06060; }
.menu-fade-enter-active, .menu-fade-leave-active { transition: opacity 0.12s; }
.menu-fade-enter, .menu-fade-leave-to { opacity: 0; }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add pixel-todo-web/src/views/calendar/WeekView.vue
git commit -m "feat: add WeekView column component with drag-drop"
```

---

### Task 7: 前端 — TodayTab 今日视图组件

**Files:**
- Create: `pixel-todo-web/src/views/calendar/TodayTab.vue`

**Design:** 顶部快速创建输入框（智能识别）、未完成待办列表、已完成待办折叠区域。支持拖拽到日历 Tab、右键菜单。

- [ ] **Step 1: 创建 TodayTab.vue**

```vue
<template>
  <div class="today-tab">
    <!-- 快速创建 -->
    <div class="today-create">
      <el-input
        v-model="newTitle"
        placeholder="输入标题，智能识别日期（如：明天下午3点开会）"
        @input="onTitleInput"
        @keyup.enter.native="handleCreate"
        size="medium"
        class="create-input"
      >
        <el-button slot="append" @click="handleCreate" :disabled="!newTitle.trim()">添加</el-button>
      </el-input>
      <div class="create-row">
        <el-select v-model="newPriority" size="mini" style="width:80px">
          <el-option label="低" :value="1"></el-option>
          <el-option label="中" :value="2"></el-option>
          <el-option label="高" :value="3"></el-option>
        </el-select>
        <el-select v-model="newCategoryId" size="mini" placeholder="分组" clearable style="width:120px">
          <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id"></el-option>
        </el-select>
        <el-date-picker
          v-model="newDueDate" size="mini" type="datetime"
          placeholder="截止日期" style="width:180px"
        ></el-date-picker>
      </div>
      <p v-if="dateHint" class="date-hint">📅 已识别：{{ dateHint }}</p>
    </div>

    <!-- 未完成待办 -->
    <div class="today-section">
      <h3 class="section-title">⚡ 未完成 ({{ pendingTodos.length }})</h3>
      <div
        v-for="todo in pendingTodos" :key="todo.id"
        :class="['today-todo-card', getPriorityClass(todo.priority)]"
        draggable="true"
        @dragstart="onDragStart($event, todo)"
        @contextmenu.prevent="onContextMenu($event, todo)"
      >
        <el-checkbox :value="false" @change="$emit('toggle', todo)" class="todo-check"></el-checkbox>
        <span class="todo-title">{{ todo.title }}</span>
        <span v-if="todo.tags && todo.tags.length" class="todo-tags">
          <span v-for="t in todo.tags" :key="t.id" class="mini-tag" :style="{ background: t.color }">{{ t.name }}</span>
        </span>
        <span class="todo-date">{{ formatDue(todo.dueDate) }}</span>
      </div>
      <div v-if="pendingTodos.length === 0" class="today-empty">
        🎉 今天没有待办事项，放松一下！
      </div>
    </div>

    <!-- 已完成待办 -->
    <div class="today-section">
      <h3 class="section-title done-title" @click="showCompleted = !showCompleted">
        ✅ 已完成 ({{ completedTodos.length }})
        <span class="collapse-icon">{{ showCompleted ? '▼' : '▶' }}</span>
      </h3>
      <div v-show="showCompleted">
        <div
          v-for="todo in completedTodos" :key="todo.id"
          class="today-todo-card completed"
          @contextmenu.prevent="onContextMenu($event, todo)"
        >
          <el-checkbox :value="true" @change="$emit('toggle', todo)" class="todo-check"></el-checkbox>
          <span class="todo-title">{{ todo.title }}</span>
          <span class="todo-date">{{ formatDue(todo.dueDate) }}</span>
        </div>
        <div v-if="completedTodos.length === 0" class="today-empty">暂无已完成的待办</div>
      </div>
    </div>

    <!-- 右键菜单 -->
    <transition name="menu-fade">
      <div v-if="ctxVisible" class="ctx-menu" :style="ctxStyle">
        <div class="ctx-item" @click="ctxToggle">标记{{ ctxTodo && ctxTodo.isCompleted === 1 ? '未' : '' }}完成</div>
        <div class="ctx-item" @click="ctxEdit">编辑</div>
        <div class="ctx-item" @click="ctxChangeDate">修改日期</div>
        <div class="ctx-item danger" @click="ctxDelete">删除</div>
      </div>
    </transition>
  </div>
</template>

<script>
import { mapState } from 'vuex';
import { parseChineseDate, formatDateTime, isSameDay, toDateStr } from '../../utils/dateParser';

export default {
  name: 'TodayTab',
  props: {
    todos: { type: Array, default: () => [] },
  },
  data() {
    return {
      newTitle: '',
      newPriority: 2,
      newCategoryId: null,
      newDueDate: null,
      dateHint: '',
      showCompleted: true,
      ctxVisible: false,
      ctxX: 0,
      ctxY: 0,
      ctxTodo: null,
    };
  },
  computed: {
    ...mapState(['user', 'categories']),
    todayTodos() {
      const ds = toDateStr(new Date());
      return this.todos.filter(t => {
        if (!t.dueDate) return false;
        return String(t.dueDate).slice(0, 10) === ds;
      });
    },
    pendingTodos() {
      return this.todayTodos.filter(t => t.isCompleted !== 1);
    },
    completedTodos() {
      return this.todayTodos.filter(t => t.isCompleted === 1);
    },
    ctxStyle() {
      return { position: 'fixed', left: this.ctxX + 'px', top: this.ctxY + 'px', zIndex: 3000 };
    },
  },
  mounted() {
    document.addEventListener('click', this.closeCtx);
  },
  beforeDestroy() {
    document.removeEventListener('click', this.closeCtx);
  },
  methods: {
    getPriorityClass(p) {
      return { 'pri-low': p === 1, 'pri-mid': p === 2, 'pri-high': p === 3 };
    },
    onTitleInput() {
      const text = this.newTitle;
      if (!text || text.length < 2) { this.dateHint = ''; return; }
      const parsed = parseChineseDate(text);
      if (parsed) {
        this.newDueDate = parsed.date;
        this.dateHint = parsed.text;
      } else { this.dateHint = ''; }
    },
    handleCreate() {
      if (!this.newTitle.trim()) return;
      const data = {
        userId: this.user.id,
        title: this.newTitle.trim(),
        priority: this.newPriority,
        categoryId: this.newCategoryId || null,
        dueDate: this.newDueDate ? formatDateTime(this.newDueDate) : formatDateTime(new Date()),
        tagIds: [],
      };
      this.$emit('create', data);
      this.newTitle = '';
      this.dateHint = '';
    },
    formatDue(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    },
    onDragStart(e, todo) {
      e.dataTransfer.setData('text/todoId', todo.id);
      e.dataTransfer.effectAllowed = 'move';
    },
    onContextMenu(e, todo) {
      this.ctxX = e.clientX;
      this.ctxY = e.clientY;
      this.ctxTodo = todo;
      this.ctxVisible = true;
    },
    closeCtx() { this.ctxVisible = false; },
    ctxToggle() {
      this.$emit('toggle', this.ctxTodo);
      this.ctxVisible = false;
    },
    ctxEdit() {
      this.$emit('edit', this.ctxTodo);
      this.ctxVisible = false;
    },
    ctxChangeDate() {
      this.$emit('changeDate', this.ctxTodo);
      this.ctxVisible = false;
    },
    ctxDelete() {
      this.$emit('delete', this.ctxTodo);
      this.ctxVisible = false;
    },
  },
};
</script>

<style scoped>
.today-tab { padding: 0; }
.today-create {
  background: #fffef9; border: 3px solid #d8d0c8;
  box-shadow: 4px 4px 0 #c0b898; padding: 16px; margin-bottom: 20px;
}
.create-input { margin-bottom: 8px; }
.create-row { display: flex; gap: 8px; }
.date-hint { margin: 6px 0 0; font-size: 12px; color: #667eea; font-weight: bold; font-family: 'Courier New', monospace; }
.today-section { margin-bottom: 20px; }
.section-title {
  font-family: 'Courier New', monospace; font-size: 16px;
  color: #5b4ae0; margin: 0 0 12px; padding: 8px 12px;
  background: #f5f5ff; border-left: 4px solid #667eea;
}
.done-title {
  cursor: pointer; user-select: none;
  background: #f5fff5; border-left-color: #5bc87a; color: #3a8840;
}
.collapse-icon { font-size: 12px; margin-left: 8px; }
.today-todo-card {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; margin-bottom: 4px;
  background: #fff; border: 2px solid #e8e0d8;
  transition: transform 0.1s;
}
.today-todo-card:hover { transform: translate(-1px, -1px); box-shadow: 2px 2px 0 #d0c8b8; }
.today-todo-card.pri-low { border-left: 4px solid #5bc87a; }
.today-todo-card.pri-mid { border-left: 4px solid #e8a040; }
.today-todo-card.pri-high { border-left: 4px solid #f06060; }
.today-todo-card.completed { opacity: 0.6; }
.today-todo-card.completed .todo-title { text-decoration: line-through; color: #aaa; }
.todo-check { margin: 0; flex-shrink: 0; }
.todo-title { flex: 1; font-weight: bold; font-size: 14px; color: #333; }
.todo-tags { display: flex; gap: 3px; flex-shrink: 0; }
.mini-tag {
  display: inline-block; padding: 1px 6px; font-size: 10px;
  font-weight: bold; color: #fff; font-family: 'Courier New', monospace;
  border: 1px solid rgba(0,0,0,0.15);
}
.todo-date { font-size: 12px; color: #999; font-family: 'Courier New', monospace; flex-shrink: 0; }
.today-empty { text-align: center; padding: 32px; color: #aaa; font-family: 'Courier New', monospace; font-size: 14px; }
.ctx-menu {
  background: #fffef9; border: 3px solid #d0c8b8;
  box-shadow: 4px 4px 0 #c0b898; min-width: 120px; padding: 4px 0;
}
.ctx-item {
  padding: 8px 16px; cursor: pointer; font-family: 'Courier New', monospace;
  font-size: 13px; font-weight: bold; color: #555;
}
.ctx-item:hover { background: #f0f0ff; color: #5b4ae0; }
.ctx-item.danger:hover { background: #fff0f0; color: #f06060; }
.menu-fade-enter-active, .menu-fade-leave-active { transition: opacity 0.12s; }
.menu-fade-enter, .menu-fade-leave-to { opacity: 0; }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add pixel-todo-web/src/views/calendar/TodayTab.vue
git commit -m "feat: add TodayTab component with drag and context menu"
```

---

### Task 8: 前端 — CalendarView 主容器组件

**Files:**
- Rewrite: `pixel-todo-web/src/views/CalendarView.vue` (替换 placeholder)
- Modify: `pixel-todo-web/src/router.js`

**Design:** 主容器管理 activeTab、currentDate、calendarTodos 状态，协调三个子组件。顶部导航栏：左右箭头 + 月份标题（点击弹出月份/年份选择器）+ 「今天」按钮。Tab 栏切换三个视图。

- [ ] **Step 1: 重写 CalendarView.vue**

```vue
<template>
  <div class="calendar-container">
    <!-- 顶部导航 -->
    <div class="cal-nav">
      <div class="nav-left">
        <el-button type="text" class="nav-arrow" @click="navPrev">◀</el-button>
        <el-button type="text" class="nav-title" @click="showDatePicker = !showDatePicker">
          {{ navTitle }}
        </el-button>
        <el-button type="text" class="nav-arrow" @click="navNext">▶</el-button>
        <el-button size="mini" class="nav-today" @click="goToday">今天</el-button>
      </div>
      <transition name="picker-slide">
        <div v-if="showDatePicker" class="date-picker-popup">
          <div class="dp-row">
            <el-button type="text" size="mini" @click="changePickerYear(-1)">◀</el-button>
            <span class="dp-year">{{ pickerYear }}年</span>
            <el-button type="text" size="mini" @click="changePickerYear(1)">▶</el-button>
          </div>
          <div class="dp-months">
            <span
              v-for="(m, i) in months"
              :key="i"
              :class="['dp-month', { active: pickerMonth === i }]"
              @click="selectMonth(i)"
            >{{ m }}</span>
          </div>
        </div>
      </transition>
    </div>

    <!-- Tab 栏 -->
    <div class="cal-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        :class="['cal-tab', { active: activeTab === tab.key }]"
        @click="switchTab(tab.key)"
        @dragover.prevent="onTabDragOver"
        @drop="onTabDrop($event, tab.key)"
      >
        <span class="tab-icon">{{ tab.icon }}</span>
        <span>{{ tab.label }}</span>
      </button>
    </div>

    <!-- 视图内容 -->
    <div v-loading="loading" class="cal-body">
      <TodayTab
        v-if="activeTab === 'today'"
        :todos="calendarTodos"
        @create="handleCreate"
        @toggle="handleToggle"
        @edit="handleEdit"
        @delete="handleDelete"
        @changeDate="handleChangeDate"
      />
      <MonthView
        v-if="activeTab === 'month'"
        :currentDate="currentDate"
        :todos="calendarTodos"
        @dayClick="onDayClick"
        @dropTodo="handleDropTodo"
      />
      <WeekView
        v-if="activeTab === 'week'"
        :currentDate="currentDate"
        :todos="calendarTodos"
        @dayClick="onDayClick"
        @dropTodo="handleDropTodo"
        @toggle="handleToggle"
        @edit="handleEdit"
        @delete="handleDelete"
      />
      <el-alert
        v-if="errorMsg"
        :title="errorMsg"
        type="error"
        show-icon
        closable
        @close="errorMsg = ''"
        style="margin: 16px"
      ></el-alert>
    </div>

    <!-- 日期详情弹窗 -->
    <DayDetailDialog
      :visible="dialogVisible"
      :date="selectedDate"
      :todos="selectedDateTodos"
      @close="dialogVisible = false"
      @create="handleCreateFromDialog"
      @toggle="handleToggle"
      @edit="handleEdit"
      @delete="handleDelete"
    />
  </div>
</template>

<script>
import { mapState } from 'vuex';
import { todoApi } from '../api';
import { getWeekStart, getWeekEnd, getMonthStart, getMonthEnd, toDateStr, formatDateTime } from '../utils/dateParser';
import TodayTab from './calendar/TodayTab.vue';
import MonthView from './calendar/MonthView.vue';
import WeekView from './calendar/WeekView.vue';
import DayDetailDialog from './calendar/DayDetailDialog.vue';

export default {
  name: 'CalendarView',
  components: { TodayTab, MonthView, WeekView, DayDetailDialog },
  data() {
    const now = new Date();
    return {
      activeTab: 'month',
      currentDate: now,
      calendarTodos: [],
      loading: false,
      errorMsg: '',
      // 弹窗
      dialogVisible: false,
      selectedDate: null,
      // 日期选择器
      showDatePicker: false,
      pickerYear: now.getFullYear(),
      pickerMonth: now.getMonth(),
      dropPendingTodoId: null,
      months: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
      tabs: [
        { key: 'today', icon: '📅', label: '今日' },
        { key: 'month', icon: '🗓️', label: '月视图' },
        { key: 'week', icon: '📋', label: '周视图' },
      ],
    };
  },
  computed: {
    ...mapState(['user']),
    navTitle() {
      const d = this.currentDate;
      if (this.activeTab === 'week') {
        const ws = getWeekStart(d);
        const we = getWeekEnd(d);
        if (ws.getMonth() === we.getMonth()) {
          return `${d.getFullYear()}年${ws.getMonth() + 1}月 (${ws.getDate()}日-${we.getDate()}日)`;
        }
        return `${ws.getMonth() + 1}/${ws.getDate()} - ${we.getMonth() + 1}/${we.getDate()}`;
      }
      return `${d.getFullYear()}年${d.getMonth() + 1}月`;
    },
    selectedDateTodos() {
      if (!this.selectedDate) return [];
      const ds = toDateStr(this.selectedDate);
      return this.calendarTodos.filter(t => {
        if (!t.dueDate) return false;
        return String(t.dueDate).slice(0, 10) === ds;
      });
    },
  },
  mounted() {
    this.loadCalendarData();
  },
  methods: {
    // ---- 导航 ----
    navPrev() {
      const d = new Date(this.currentDate);
      if (this.activeTab === 'week') {
        d.setDate(d.getDate() - 7);
      } else {
        d.setMonth(d.getMonth() - 1);
      }
      this.currentDate = d;
      this.loadCalendarData();
    },
    navNext() {
      const d = new Date(this.currentDate);
      if (this.activeTab === 'week') {
        d.setDate(d.getDate() + 7);
      } else {
        d.setMonth(d.getMonth() + 1);
      }
      this.currentDate = d;
      this.loadCalendarData();
    },
    goToday() {
      this.currentDate = new Date();
      this.activeTab = 'today';
      this.loadCalendarData();
    },
    switchTab(key) {
      this.activeTab = key;
      this.loadCalendarData();
    },

    // ---- 日期选择器 ----
    changePickerYear(delta) {
      this.pickerYear += delta;
    },
    selectMonth(m) {
      this.pickerMonth = m;
      this.showDatePicker = false;
      this.currentDate = new Date(this.pickerYear, m, 1);
      if (this.activeTab === 'today') {
        this.activeTab = 'month';
      }
      this.loadCalendarData();
    },

    // ---- 数据加载 ----
    async loadCalendarData() {
      if (!this.user) return;
      this.loading = true;
      this.errorMsg = '';
      try {
        let start, end;
        if (this.activeTab === 'today') {
          // 今日视图：加载本月数据
          start = getMonthStart(this.currentDate);
          end = getMonthEnd(this.currentDate);
        } else if (this.activeTab === 'week') {
          start = getWeekStart(this.currentDate);
          end = getWeekEnd(this.currentDate);
        } else {
          // 月视图：加载当月 + 前后一周 padding
          start = getMonthStart(this.currentDate);
          start.setDate(start.getDate() - 7);
          end = getMonthEnd(this.currentDate);
          end.setDate(end.getDate() + 7);
        }
        const sStr = formatDateTime(start);
        const eStr = formatDateTime(end);
        const result = await todoApi.calendar(sStr, eStr);
        if (result.code === 200) {
          this.calendarTodos = result.data || [];
        } else {
          this.errorMsg = result.message || '加载失败';
        }
      } catch (e) {
        this.errorMsg = '加载日历数据失败';
      } finally {
        this.loading = false;
      }
    },

    // ---- 日期点击 ----
    onDayClick(date) {
      this.selectedDate = date;
      this.dialogVisible = true;
    },

    // ---- CRUD ----
    async handleCreate(data) {
      try {
        const result = await todoApi.create(data);
        if (result.code === 200) {
          this.$message.success('创建成功');
          await this.loadCalendarData();
        } else {
          this.$message.error(result.message || '创建失败');
        }
      } catch (e) {
        this.$message.error('网络错误');
      }
    },
    async handleCreateFromDialog(data) {
      await this.handleCreate(data);
    },
    async handleToggle(todo) {
      try {
        const result = await todoApi.toggleComplete(todo.id);
        if (result.code === 200) {
          this.calendarTodos = this.calendarTodos.map(t =>
            t.id === result.data.id ? result.data : t
          );
        }
      } catch (e) {
        this.$message.error('操作失败');
      }
    },
    handleEdit(todo) {
      // 切换到 TodoList 页面编辑 (或内联编辑)
      this.$router.push('/todos').catch(() => {});
    },
    async handleDelete(todo) {
      try {
        await this.$confirm('确定删除这个待办吗？', '提示', {
          confirmButtonText: '确定', cancelButtonText: '取消',
        });
        const result = await todoApi.delete(todo.id);
        if (result.code === 200) {
          this.calendarTodos = this.calendarTodos.filter(t => t.id !== todo.id);
          this.$message.success('删除成功');
        }
      } catch (e) {
        if (e !== 'cancel') this.$message.error('删除失败');
      }
    },

    // ---- 拖拽 ----
    async handleDropTodo({ todoId, date }) {
      try {
        const dueDate = formatDateTime(date);
        const result = await todoApi.update(todoId, { userId: this.user.id, dueDate });
        if (result.code === 200) {
          await this.loadCalendarData();
          this.$message.success('日期已更新');
        } else {
          this.$message.error(result.message || '更新失败');
        }
      } catch (e) {
        this.$message.error('操作失败');
      }
    },

    // ---- 从今日拖到日历Tab ----
    onTabDragOver(e) {
      e.dataTransfer.dropEffect = 'move';
    },
    onTabDrop(e, tabKey) {
      const todoId = e.dataTransfer.getData('text/todoId');
      if (todoId && tabKey !== 'today') {
        this.activeTab = tabKey;
        // 让用户点击目标日期
        this.$message.info('请点击目标日期完成安排');
        this.dropPendingTodoId = todoId;
      }
    },
    handleChangeDate(todo) {
      // 右键"修改日期"：切换到月视图让用户点选
      this.activeTab = 'month';
      this.$message.info('请在日历上点击目标日期');
      this.dropPendingTodoId = todo.id;
    },
  },
  watch: {
    // 当有拖拽中的待办时，点击日期完成拖拽
    dialogVisible(val) {
      if (!val && this.dropPendingTodoId && this.selectedDate) {
        this.handleDropTodo({ todoId: this.dropPendingTodoId, date: this.selectedDate });
        this.dropPendingTodoId = null;
      }
    },
  },
};
</script>

<style scoped>
.calendar-container { padding: 20px 32px; }

/* 导航栏 */
.cal-nav {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 16px; position: relative;
}
.nav-left { display: flex; align-items: center; gap: 8px; }
.nav-arrow {
  font-size: 16px; color: #5b4ae0; font-weight: bold; padding: 4px 8px;
}
.nav-arrow:hover { background: #f0f0ff; }
.nav-title {
  font-size: 18px; font-weight: bold; color: #5b4ae0;
  font-family: 'Courier New', monospace; padding: 4px 12px;
  border: 2px solid #d8d0c8; background: #fffef9;
  min-width: 180px; text-align: center;
}
.nav-title:hover { background: #f5f5ff; border-color: #667eea; }
.nav-today {
  border: 2px solid #667eea; color: #667eea; font-weight: bold;
  font-family: 'Courier New', monospace;
}
.nav-today:hover { background: #667eea; color: #fff; }

/* 日期选择器弹出 */
.date-picker-popup {
  position: absolute; top: 44px; left: 80px;
  background: #fffef9; border: 3px solid #d0c8b8;
  box-shadow: 4px 4px 0 #c0b898; padding: 12px; z-index: 100;
  min-width: 280px;
}
.dp-row { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 8px; }
.dp-year { font-weight: bold; font-size: 16px; color: #5b4ae0; font-family: 'Courier New', monospace; }
.dp-months { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.dp-month {
  text-align: center; padding: 6px; cursor: pointer;
  border: 2px solid #e8e0d8; font-family: 'Courier New', monospace;
  font-size: 13px; font-weight: bold; color: #555;
}
.dp-month:hover { background: #f5f5ff; border-color: #667eea; color: #5b4ae0; }
.dp-month.active { background: #667eea; color: #fff; border-color: #4a5ec8; }

/* Tab 栏 */
.cal-tabs { display: flex; gap: 0; margin-bottom: 20px; }
.cal-tab {
  padding: 10px 24px; border: none; background: #fff;
  border: 3px solid #d0d0e0; font-weight: bold; font-size: 15px;
  font-family: 'Courier New', monospace; color: #8888aa; cursor: pointer;
  transition: all 0.15s; border-right: none;
}
.cal-tab:last-child { border-right: 3px solid #d0d0e0; }
.cal-tab:hover { background: #f0f0ff; color: #5566cc; }
.cal-tab.active { background: #667eea; color: #fff; border-color: #4a5ec8; }
.tab-icon { margin-right: 6px; }

.cal-body { min-height: 400px; }

/* ===== 全局弹框像素风 ===== */
.calendar-container >>> .el-dialog {
  background: #fffef9; border: 4px solid #d0c8b8;
  box-shadow: 8px 8px 0 #c0b898;
}
.calendar-container >>> .el-dialog__header {
  background: linear-gradient(135deg, #667eea 0%, #8b5cf6 100%);
  padding: 16px 20px; border-bottom: 3px solid #4a3ec8;
}
.calendar-container >>> .el-dialog__title {
  color: #fff; font-weight: bold; font-family: 'Courier New', monospace; font-size: 18px;
}
.calendar-container >>> .el-dialog__headerbtn .el-dialog__close { color: #fff; font-weight: bold; }
.calendar-container >>> .el-dialog__body { padding: 24px 20px; }
.calendar-container >>> .el-input__inner {
  border: 2px solid #d0c8b8; background: #fffef9;
}
.calendar-container >>> .el-input__inner:focus { border-color: #667eea; }
.calendar-container >>> .el-button {
  border: 3px solid; font-weight: bold; font-family: 'Courier New', monospace;
  box-shadow: 3px 3px 0; transition: all 0.15s;
}
.calendar-container >>> .el-button--primary {
  background: #667eea; border-color: #4a5ec8;
  box-shadow: 3px 3px 0 #4a5ec8; color: #fff;
}
.calendar-container >>> .el-button--primary:hover {
  background: #7b8ff5; transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #4a5ec8;
}
.calendar-container >>> .el-button--default {
  background: #fff; border-color: #b0b0cc;
  box-shadow: 3px 3px 0 #b0b0cc; color: #666;
}
.calendar-container >>> .el-message-box {
  background: #fffef9; border: 4px solid #d0c8b8;
  box-shadow: 8px 8px 0 #c0b898;
}
.picker-slide-enter-active, .picker-slide-leave-active { transition: all 0.2s; }
.picker-slide-enter, .picker-slide-leave-to { opacity: 0; transform: translateY(-8px); }
</style>
```

- [ ] **Step 2: 更新 router.js — import 路径**

`router.js` 第 7 行原本是：
```javascript
import CalendarView from './views/placeholder/CalendarView.vue';
```
改为：
```javascript
import CalendarView from './views/CalendarView.vue';
```

路由配置第 27 行保持不变（路径仍是 `/calendar`）。

- [ ] **Step 3: 构建验证**

```bash
cd pixel-todo-web && npm run build 2>&1 | tail -30
```
Expected: 无编译错误，dist/ 正常生成。

- [ ] **Step 4: Commit**

```bash
git add pixel-todo-web/src/views/CalendarView.vue pixel-todo-web/src/views/placeholder/CalendarView.vue pixel-todo-web/src/router.js
git commit -m "feat: implement CalendarView main container with 3 tabs"
```

---

### Task 9: 集成验证与 PROGRESS.md 更新

**Files:**
- Modify: `pixel-todo-web/PROGRESS.md`

- [ ] **Step 1: 更新 PROGRESS.md**

修改 Phase 3 状态和进度条：
```
Phase 3       日历视图+今日视图       100%  ✅ 已完成
```

在 Phase 2 完成后新增 Phase 3 完成记录：
```markdown
## Phase 3: 日历视图 + 今日视图 — ✅ 已完成

### 新增前端文件
| 文件 | 说明 |
|---|---|
| `src/views/CalendarView.vue` | 日历主页面（3 Tab + 导航栏 + 日期选择器） |
| `src/views/calendar/TodayTab.vue` | 今日视图 Tab（快速创建 + 未完成/已完成区域 + 拖拽 + 右键菜单） |
| `src/views/calendar/MonthView.vue` | 月视图（7×6 网格 + 待办数量角标 + 拖拽改期） |
| `src/views/calendar/WeekView.vue` | 周视图（7 列布局 + 拖拽改期 + 右键菜单） |
| `src/views/calendar/DayDetailDialog.vue` | 日期详情弹窗（待办列表 + 智能识别创建） |
| `src/utils/dateParser.js` | 日期解析工具函数（从 TodoList 提取） |

### 修改前端文件
| 文件 | 变更 |
|---|---|
| `src/api/index.js` | 新增 `todoApi.calendar()` |
| `src/router.js` | CalendarView import 路径更新 |
| `src/views/TodoList.vue` | 日期解析改用共享工具函数 |

### 新增后端接口
- `POST /api/todo/calendar?startDate=&endDate=` — 按日期范围查询待办

### 新增后端文件
| 文件 | 变更 |
|---|---|
| `controller/TodoController.java` | 新增 `/calendar` 端点 |
| `service/TodoService.java` | 新增 `findByDateRange` 方法 |
```

并更新顶部日期和进度概览。

- [ ] **Step 2: Commit**

```bash
git add pixel-todo-web/PROGRESS.md
git commit -m "docs: update PROGRESS.md for Phase 3 completion"
```

---

## 文件结构总览

```
完成后的文件变更：
  [后端]
  ✏️ pixel-todo-backend/.../controller/TodoController.java   (+12 行)
  ✏️ pixel-todo-backend/.../service/TodoService.java          (+10 行)
  
  [前端]
  ✨ pixel-todo-web/src/utils/dateParser.js                   (新文件 ~200 行)
  ✨ pixel-todo-web/src/views/calendar/DayDetailDialog.vue    (新文件 ~180 行)
  ✨ pixel-todo-web/src/views/calendar/MonthView.vue          (新文件 ~180 行)
  ✨ pixel-todo-web/src/views/calendar/WeekView.vue           (新文件 ~220 行)
  ✨ pixel-todo-web/src/views/calendar/TodayTab.vue           (新文件 ~280 行)
  ✨ pixel-todo-web/src/views/CalendarView.vue                (重写 ~310 行)
  ✏️ pixel-todo-web/src/api/index.js                          (+4 行)
  ✏️ pixel-todo-web/src/router.js                              (import 路径变更)
  ✏️ pixel-todo-web/src/views/TodoList.vue                     (重构日期解析)
  ✏️ pixel-todo-web/PROGRESS.md                                (更新进度)
```
