# Phase 3: 日历视图 + 今日视图 — 设计文档

> 日期: 2026-06-05
> 状态: 已确认

---

## 1. 目标

为像素待办 App 添加日历视图（月视图 + 周视图）和今日视图，三者在同一个页面内通过 Tab 切换。

## 2. 架构设计

### 2.1 组件树

```
CalendarView.vue (主页面容器)
├── 顶部导航栏 (内联)
│   ├── ← → 箭头按钮（切换上月/下月 或 上周/下周）
│   ├── 日期标题按钮（点击弹出月份/年份选择器）
│   └── 「今天」按钮（快速回到当前日期）
│
├── Tab 切换栏 (内联)
│   ├── 📅 今日
│   ├── 🗓️ 月视图（默认激活）
│   └── 📋 周视图
│
├── Tab: 今日视图 (TodayTab.vue)
│   ├── ⚡ 未完成区域
│   │   ├── 快速创建输入框
│   │   └── 待办卡片列表（可拖拽到日历Tab，内联勾选完成，右键菜单）
│   └── ✅ 已完成区域
│       └── 已完成待办列表（带删除线样式，可撤销完成）
│
├── Tab: 月视图 (MonthView.vue)
│   └── 7×6 日期网格
│       └── 每个格子显示：日期数字 + 待办数量角标
│       └── 点击格子 → DayDetailDialog.vue
│
└── Tab: 周视图 (WeekView.vue)
    └── 7列布局（周一至周日）
        └── 每列显示：星期标题 + 日期 + 待办卡片列表
        └── 点击卡片 → DayDetailDialog.vue
        └── 卡片可拖拽到其他列（改期）
```

### 2.2 共用子组件

```
DayDetailDialog.vue (日期详情弹窗)
├── 日期标题 + 星期
├── 当日待办列表
│   ├── 每条待办：优先级色条 + 标题 + 标签 + 完成勾选框
│   ├── 右键菜单：编辑 / 删除 / 标记完成/未完成
│   └── 空状态："暂无待办"
├── 快速创建区域
│   ├── 标题输入框（支持智能日期识别，复用 TodoList.vue 逻辑）
│   ├── 优先级选择
│   ├── 分组选择
│   ├── 截止日期（自动填入当前日期）
│   └── 创建按钮
└── 关闭按钮
```

## 3. 数据流

### 3.1 状态管理

日历页使用组件内部状态（`data()`），不存入 Vuex store，因为日历数据是视图级别的临时数据：

```javascript
data() {
  return {
    activeTab: 'month',        // 'today' | 'month' | 'week'
    currentDate: new Date(),   // 当前导航日期
    calendarTodos: [],         // 当前日期范围内的待办
    selectedDate: null,        // 当前选中的日期（用于弹窗）
    dialogVisible: false,      // 弹窗可见性
    loading: false,            // 加载状态
  }
}
```

### 3.2 API 调用

**复用已有接口：**
- `todoApi.list()` — 今日视图获取当天待办
- `todoApi.create()` / `todoApi.update()` / `todoApi.delete()` / `todoApi.toggleComplete()` — CRUD

**新增接口（需要前后端同时开发）：**

```
POST /api/todo/calendar
  ?startDate=2026-06-01T00:00:00  (必填, ISO格式)
  &endDate=2026-06-30T23:59:59    (必填, ISO格式)

Response: ApiResponse<List<Todo>>
  - 返回该用户在该范围内所有未删除的待办
  - 每条 Todo 包含 tags 信息
  - 不按状态过滤（包含已完成和未完成）
```

**前端 api 封装：**
```javascript
// src/api/index.js 中新增
calendar(startDate, endDate) {
  return axiosInstance.post('/todo/calendar', null, {
    params: { startDate, endDate }
  });
}
```

### 3.3 数据加载时机

| 视图 | 触发时机 | 请求参数 |
|------|----------|----------|
| 月视图 | 进入视图 / 切换月份 | 月初 ~ 月末（含前后各一周的 padding） |
| 周视图 | 进入视图 / 切换周 | 周一 ~ 周日 |
| 今日视图 | 进入视图 | 复用 `todoApi.list()`，不传日期过滤器，前端筛选当天 |

### 3.4 拖拽数据流

```
拖拽开始 (dragstart)
  → 记录待办 ID + 源日期
  → 拖到目标日期 (drop)
  → 调用 todoApi.update(id, { dueDate: 目标日期 })
  → 成功后刷新日历数据
  → 失败则回滚 + 提示错误
```

## 4. 交互规范

### 4.1 颜色编码

待办卡片的左侧色条颜色按优先级：
- 高(3) → `#f06060` (红)
- 中(2) → `#e8a040` (橙)
- 低(1) → `#5bc87a` (绿)

### 4.2 右键菜单

使用 Element UI 无内置右键菜单，需自定义实现：
- 监听 `@contextmenu.prevent` 事件
- 弹出定位的 `<div>` 菜单，包含编辑/删除/完成选项
- 点击外部关闭

### 4.3 月视图日期格子

- 每个格子：7行6列标准月历
- 格子上方显示日期（1-31）
- 有待办时显示数量角标（如 `3`）
- 无待办时角标不显示
- 今天格子高亮（背景色 `#f5f5ff`，边框 `#667eea`）
- 非当月日期灰色显示

### 4.4 周视图列

- 7列：周一 ~ 周日
- 每列顶部：星期名称 + 日期（如 `周三 6/4`）
- 今天所在列高亮
- 待办以紧凑卡片展示：优先级色条 + 标题
- 空列显示淡色占位文字

### 4.5 今日视图

- 顶部快速创建输入框（类似 TodoList 的智能识别）
- 「未完成」区域在上，卡片样式同周视图
- 「已完成」区域在下，折叠面板可展开/收起
- 已完成待办带删除线 + 灰色样式

## 5. 后端变更

### 5.1 新增接口

**TodoController.java**:
```java
@PostMapping("/calendar")
public ApiResponse<List<Todo>> calendar(
    @RequestParam String startDate,
    @RequestParam String endDate) {
    String userId = getCurrentUserId();
    return ApiResponse.success(
        todoService.findByDateRange(userId, startDate, endDate)
    );
}
```

**TodoService.java**:
```java
public List<Todo> findByDateRange(String userId, String startDate, String endDate) {
    // 查询 dueDate 在 [startDate, endDate] 范围内
    // 且 userId = userId, isDeleted = 0
    // 结果按 dueDate ASC 排序
    // 调用 enrichWithTags() 批量填充 tags
}
```

**TodoMapper.java**: 新增方法对应 MyBatis-Plus QueryWrapper 或手写 SQL。

### 5.2 无数据库变更

Phase 3 不涉及新的数据库表或字段变更，完全使用已有的 `PIXEL_TODO` 表数据。

## 6. 前端文件清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `src/views/CalendarView.vue` | **重写** | 替换 placeholder，主页面容器 |
| `src/views/calendar/TodayTab.vue` | **新建** | 今日视图 Tab 内容 |
| `src/views/calendar/MonthView.vue` | **新建** | 月视图组件 |
| `src/views/calendar/WeekView.vue` | **新建** | 周视图组件 |
| `src/views/calendar/DayDetailDialog.vue` | **新建** | 日期详情弹窗（共用） |
| `src/api/index.js` | **修改** | 新增 `todoApi.calendar()` |
| `src/router.js` | **修改** | 更新 CalendarView 的 import 路径 |

## 7. 后端文件清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `controller/TodoController.java` | **修改** | 新增 `/calendar` 端点 |
| `service/TodoService.java` | **修改** | 新增 `findByDateRange` 方法 |
| `mapper/TodoMapper.java` | **修改** | 新增按日期范围查询方法（可用 MyBatis-Plus QueryWrapper） |

## 8. 样式要求

- 像素风格主题：粗边框 (`3px solid`)、硬阴影 (`4px 4px 0`)、等宽字体 (`Courier New`)
- 配色与现有 TodoList 一致：主色 `#667eea`、背景 `#fffef9`、边框 `#d8d0c8`
- 今天高亮：背景 `#f5f5ff`，边框 `#667eea`
- 已完成待办：`text-decoration: line-through; color: #aaa;`

## 9. 边界情况

- **无待办**：日期格子无角标，弹窗显示空状态
- **月末/月初**：跨月日期的 padding 格子（非当月）灰色显示
- **加载失败**：显示 Element UI `el-alert` 错误提示 + 重试按钮
- **拖拽到同一天**：不做任何操作
- **过期待办**：在日历上正常显示（按截止日期），但用红色虚线边框标识
- **未来月份无数据**：正常展示空日历
