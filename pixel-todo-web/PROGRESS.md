# 像素待办 (Pixel Todo) — 项目进度追踪

> 最后更新: 2026-06-05 (Phase 3 已完成)

---

## 整体进度概览

```
菜单系统      ████████████████████ 100%  ✅ 已完成
Phase 1       清单分组+标签         100%  ✅ 已完成
Phase 2       智能识别+搜索+排序    100%  ✅ 已完成
Phase 3       日历视图+今日视图       100%  ✅ 已完成
Phase 4       子任务+周期+提醒        0%  ⏳ 待开始
Phase 5       看板+习惯+番茄          0%  ⏳ 待开始
Phase 6       协作+成就+主题          0%  ⏳ 待开始
```

---

## 已完成功能

### 基础架构
- [x] Vue 2 + Element UI 前端框架
- [x] Spring Boot 2.7 + MyBatis-Plus + Oracle 后端
- [x] JWT 登录/注册
- [x] 待办基本 CRUD
- [x] 优先级（低/中/高）
- [x] 截止日期（表格展示 + 编辑回显）
- [x] 全部/未完成/已完成筛选
- [x] API 接口全部对齐 `@PostMapping` 规范
- [x] 描述输入框修复（`el-textarea` → `el-input type="textarea"`）
- [x] 像素风格 UI 全局美化（明亮配色）

### 菜单系统
- [x] `PIXEL_MENU` 数据库表
- [x] 菜单实体/Mapper/Service/Controller
- [x] 登录时返回菜单列表
- [x] 前端 Layout.vue 侧边栏动态渲染菜单
- [x] 5 个菜单项：待办管理、智能识别、日历视图、番茄专注、习惯打卡
- [x] 4 个占位页面（后 4 个菜单的占位组件）
- [x] 页面刷新时菜单从 localStorage 恢复

---

## Phase 1: 清单分组 + 标签 — ✅ 已完成

### 新增后端文件
| 文件 | 说明 |
|---|---|
| `entity/Category.java` | 分类实体，@TableName("PIXEL_CATEGORY") |
| `entity/Tag.java` | 标签实体，@TableName("PIXEL_TAG") |
| `entity/TodoTag.java` | 关联实体，@TableName("PIXEL_TODO_TAG") |
| `mapper/CategoryMapper.java` | 分类 Mapper |
| `mapper/TagMapper.java` | 标签 Mapper |
| `mapper/TodoTagMapper.java` | 关联 Mapper |
| `dto/CreateCategoryRequest.java` | 创建分类 DTO |
| `dto/CreateTagRequest.java` | 创建标签 DTO |
| `service/CategoryService.java` | 分类 CRUD |
| `service/TagService.java` | 标签 CRUD + 批量查询 findTagsByTodoIds |
| `controller/CategoryController.java` | POST /api/category/list\|create\|update/{id}\|delete/{id} |
| `controller/TagController.java` | POST /api/tag/list\|create\|delete/{id} |

### 修改后端文件
| 文件 | 变更 |
|---|---|
| `entity/Todo.java` | 增加 categoryId(String) + tags(@TableField(exist=false)) + tagIds(transient) |
| `dto/CreateTodoRequest.java` | 增加 categoryId + tagIds |
| `service/TodoService.java` | 增加分类过滤、syncTags(删+插)、enrichWithTags(批量) |
| `controller/TodoController.java` | /list 增加 categoryId 参数，/create 映射 tagIds，/update 映射 categoryId+tagIds |
| `config/DatabaseInitializer.java` | 建 PIXEL_CATEGORY、PIXEL_TAG、PIXEL_TODO_TAG，ALTER TABLE 加 category_id |

### 修改前端文件
| 文件 | 变更 |
|---|---|
| `src/store.js` | 增加 categories/tags/selectedCategoryId 状态及对应 mutations/actions/getters |
| `src/api/index.js` | 增加 categoryApi、tagApi |
| `src/views/Layout.vue` | 侧边栏保持简洁（仅菜单），分类筛选+管理移到 TodoList 工具栏 |
| `src/views/TodoList.vue` | 工具栏增加分类下拉筛选 +「管理分组」弹框（含增删改），表格增加标签列+分组列，弹框增加分组选择器+标签多选+行内标签创建，watch selectedCategoryId 筛选 |

### 新增数据库表
- `PIXEL_CATEGORY`(id, user_id, name, color, sort_order, ...)
- `PIXEL_TAG`(id, user_id, name, color, ...)
- `PIXEL_TODO_TAG`(todo_id, tag_id, PK)
- `PIXEL_TODO` 增加 `category_id VARCHAR2(64)` 列

---

---

## Phase 2: 智能识别 + 搜索 + 排序 — ✅ 已完成

### 2.1 智能识别
- npm 安装 `chrono-node`
- 标题输入框监听输入，自动识别中文自然语言日期（如"明天下午3点开会"）
- 识别到日期后自动回填截止日期选择器，显示蓝色提示标签
- 点击 ✕ 可清除识别结果和日期
- 依赖: `chrono-node`

### 2.2 搜索
- 后端 `TodoService` 增加 `applyKeywordFilter`：title/description 模糊匹配
- Controller `/list` 增加 `keyword` 参数
- 前端工具栏增加搜索框，400ms 防抖自动搜索，支持一键清除

### 2.3 排序
- 后端 `TodoService` 增加 `applySort`：支持 createTime/priority/dueDate + asc/desc
- Controller `/list` 增加 `sortBy`、`sortOrder` 参数
- 前端工具栏增加排序下拉 + 升降序切换按钮

---

## Phase 3-6: 待规划

| Phase | 内容 | 状态 |
|-------|------|------|
| 3 | 日历视图 + 今日视图 | ⏳ |
| 4 | 子任务 + 周期任务 + 提醒 + 回收站 | ⏳ |
| 5 | 看板视图 + 习惯打卡 + 番茄专注 | ⏳ |
| 6 | 协作共享 + 成就系统 + 主题 | ⏳ |

---

## 调用方式

以后每次和我沟通时，如果你想让我接着干活，可以：

1. **直接说"继续 Phase 1"** — 我会先查看本文档确认当前进度
2. **说"查看进度"** — 我会读取本文档告诉你当前状态
3. **说"从 Step N 继续"** — 我会从指定步骤开始

我会在每次任务完成后更新本文档的"最后更新"日期和对应进度。
