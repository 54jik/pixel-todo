<template>
  <div class="todo-container">
    <div class="toolbar">
      <div class="filter-tabs">
        <button
          :class="['filter-tab', { active: filterStatus === 'all' }]"
          @click="filterStatus = 'all'"
        >
          <span class="tab-icon">📋</span>
          <span>全部</span>
        </button>
        <button
          :class="['filter-tab', { active: filterStatus === 0 }]"
          @click="filterStatus = 0"
        >
          <span class="tab-icon">⚡</span>
          <span>未完成</span>
        </button>
        <button
          :class="['filter-tab', { active: filterStatus === 1 }]"
          @click="filterStatus = 1"
        >
          <span class="tab-icon">✅</span>
          <span>已完成</span>
        </button>
        <button
          :class="['filter-tab upcoming', { active: filterStatus === 'upcoming' }]"
          @click="filterStatus = 'upcoming'"
        >
          <span class="tab-icon">⏰</span>
          <span>快超期</span>
        </button>
      </div>
      <div class="toolbar-center">
        <el-select
          v-model="categoryFilter"
          placeholder="全部分组"
          class="category-filter"
          @change="onCategoryFilterChange"
        >
          <el-option label="📂 全部分组" value="all"> </el-option>
          <el-option
            v-for="cat in categories"
            :key="cat.id"
            :label="cat.name"
            :value="cat.id"
          >
          </el-option>
          <el-option label="📁 未分类" value="UNCATEGORIZED"> </el-option>
        </el-select>
        <el-button
          type="text"
          @click="openAddCategoryDialog"
          class="manage-cat-btn"
          >＋ 管理分组</el-button
        >
      </div>
      <div class="toolbar-right">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索标题或描述..."
          class="search-input"
          clearable
          @blur="onSearchBlur"
          @clear="onSearchClear"
          @keyup.enter.native="onSearchBlur"
        >
          <i slot="prefix" class="el-input__icon el-icon-search"></i>
        </el-input>
        <el-button type="primary" @click="openAddModal">
          <i class="el-icon-plus"></i> 添加待办
        </el-button>
      </div>
    </div>

    <div class="stats-card">
      <div
        :class="['stat-item', { active: filterStatus === 'all' }]"
        @click="filterStatus = 'all'"
      >
        <div class="stat-icon-box total">
          <span class="stat-emoji">📋</span>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ counts.all }}</div>
          <div class="stat-label">全部待办</div>
        </div>
      </div>
      <div
        :class="['stat-item', { active: filterStatus === 0 }]"
        @click="filterStatus = 0"
      >
        <div class="stat-icon-box pending">
          <span class="stat-emoji">⚡</span>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ counts.pending }}</div>
          <div class="stat-label">未完成</div>
        </div>
      </div>
      <div
        :class="['stat-item', { active: filterStatus === 1 }]"
        @click="filterStatus = 1"
      >
        <div class="stat-icon-box completed">
          <span class="stat-emoji">✅</span>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ counts.completed }}</div>
          <div class="stat-label">已完成</div>
        </div>
      </div>
      <div
        :class="['stat-item upcoming', { active: filterStatus === 'upcoming' }]"
        @click="filterStatus = 'upcoming'"
      >
        <div class="stat-icon-box urgent">
          <span class="stat-emoji">⏰</span>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ counts.upcoming }}</div>
          <div class="stat-label">快超期</div>
        </div>
      </div>
    </div>

    <el-card class="todo-list-card">
      <el-table :data="filteredTodos" border>
        <el-table-column prop="title" label="标题" min-width="200">
          <template slot-scope="scope">
            <span :class="{ completed: scope.row.isCompleted === 1 }">
              {{ scope.row.title }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="描述" min-width="300">
          <template slot-scope="scope">
            {{ scope.row.description || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="优先级" width="100">
          <template slot-scope="scope">
            <el-tag :type="getPriorityType(scope.row.priority)">
              {{ getPriorityText(scope.row.priority) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="标签" width="150">
          <template slot-scope="scope">
            <span
              v-if="scope.row.tags && scope.row.tags.length > 0"
              class="tag-chips"
            >
              <span
                v-for="tag in scope.row.tags"
                :key="tag.id"
                class="tag-chip"
                :style="{ background: tag.color }"
              >
                {{ tag.name }}
              </span>
            </span>
            <span v-else style="color: #ccc">-</span>
          </template>
        </el-table-column>
        <el-table-column label="分组" width="100">
          <template slot-scope="scope">
            <span
              v-if="scope.row.categoryId"
              class="cat-badge"
              :style="{ borderColor: getCategoryColor(scope.row.categoryId) }"
            >
              {{ getCategoryName(scope.row.categoryId) }}
            </span>
            <span v-else style="color: #ccc">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="isCompleted" label="状态" width="100">
          <template slot-scope="scope">
            <el-tag :type="scope.row.isCompleted === 1 ? 'success' : 'warning'">
              {{ scope.row.isCompleted === 1 ? '已完成' : '未完成' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="dueDate" label="截止日期" width="180">
          <template slot-scope="scope">
            {{ formatDate(scope.row.dueDate) || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280">
          <template slot-scope="scope">
            <el-button type="text" @click="toggleTodo(scope.row)">
              {{ scope.row.isCompleted === 1 ? '标记未完成' : '标记完成' }}
            </el-button>
            <el-button type="text" @click="openEditModal(scope.row)"
              >编辑</el-button
            >
            <el-button type="text" @click="deleteTodo(scope.row)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="pageSize"
          :current-page.sync="currentPage"
          :page-sizes="[10, 20, 50, 100]"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>

      <div v-if="filteredTodos.length === 0" class="empty-state">
        <el-empty description="暂无待办事项" />
      </div>
    </el-card>

    <el-dialog :title="modalTitle" :visible.sync="modalVisible" width="500px" :close-on-click-modal="false">
      <el-form :model="todoForm" ref="todoForm" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input
            v-model="todoForm.title"
            placeholder="输入标题（支持智能识别日期，如：明天下午3点开会）"
            @input="onTitleInput"
          ></el-input>
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            type="textarea"
            v-model="todoForm.description"
            placeholder="请输入描述"
          ></el-input>
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-select v-model="todoForm.priority">
            <el-option label="低" :value="1"></el-option>
            <el-option label="中" :value="2"></el-option>
            <el-option label="高" :value="3"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="分组" prop="categoryId">
          <el-select
            v-model="todoForm.categoryId"
            placeholder="选择分组（可选）"
            clearable
          >
            <el-option
              v-for="cat in categories"
              :key="cat.id"
              :label="cat.name"
              :value="cat.id"
            >
              <span
                class="inline-dot"
                :style="{ background: cat.color }"
              ></span>
              <span>{{ cat.name }}</span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="标签" prop="tagIds">
          <el-select
            v-model="todoForm.tagIds"
            multiple
            placeholder="选择标签（可选）"
          >
            <el-option
              v-for="tag in allTags"
              :key="tag.id"
              :label="tag.name"
              :value="tag.id"
            >
              <span
                class="inline-dot"
                :style="{ background: tag.color }"
              ></span>
              <span>{{ tag.name }}</span>
            </el-option>
          </el-select>
          <el-button
            type="text"
            size="mini"
            @click="openAddTagDialog"
            style="margin-top: 6px"
          >
            ＋ 新建标签
          </el-button>
        </el-form-item>
        <el-form-item label="截止日期" prop="dueDate">
          <el-date-picker
            ref="dueDatePicker"
            v-model="todoForm.dueDate"
            type="datetime"
            placeholder="请选择截止日期"
          >
          </el-date-picker>
        </el-form-item>
        <el-form-item label="子任务" prop="subtasks">
          <div class="subtask-section">
            <div class="subtask-progress" v-if="subtaskList.length > 0">
              <div class="progress-text">
                进度 {{ completedSubtaskCount }}/{{ subtaskList.length }}
              </div>
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: subtaskPercent + '%' }"></div>
              </div>
            </div>
            <div
              v-for="(st, idx) in subtaskList"
              :key="st.id || st._key"
              class="subtask-row"
            >
              <el-checkbox
                :value="st.isCompleted === 1"
                @change="toggleSubtask(st, idx)"
              ></el-checkbox>
              <el-input
                v-if="st._editing"
                v-model="st._editTitle"
                size="small"
                class="subtask-input"
                @keyup.enter.native="saveSubtaskEdit(st)"
                @blur="saveSubtaskEdit(st)"
              ></el-input>
              <span
                v-else
                :class="['subtask-title', { done: st.isCompleted === 1 }]"
                @dblclick="startEditSubtask(st)"
              >{{ st.title }}</span>
              <el-button
                type="text"
                size="mini"
                icon="el-icon-edit"
                @click="startEditSubtask(st)"
              ></el-button>
              <el-button
                type="text"
                size="mini"
                icon="el-icon-delete"
                @click="removeSubtask(idx)"
              ></el-button>
            </div>
            <div class="subtask-add">
              <el-input
                v-model="newSubtaskTitle"
                size="small"
                placeholder="＋ 添加子任务"
                class="subtask-input"
                @keyup.enter.native="addSubtask"
              ></el-input>
            </div>
          </div>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="modalVisible = false">取消</el-button>
        <el-button type="primary" @click="saveTodo">保存</el-button>
      </div>
    </el-dialog>

    <!-- 新建标签弹框 -->
    <el-dialog
      title="新建标签"
      :visible.sync="tagDialogVisible"
      width="350px"
      :close-on-click-modal="false"
      append-to-body
    >
      <el-form :model="newTagForm" label-width="60px">
        <el-form-item label="名称">
          <el-input v-model="newTagForm.name" placeholder="标签名称"></el-input>
        </el-form-item>
        <el-form-item label="颜色">
          <div class="color-palette">
            <span
              v-for="c in colorPalette"
              :key="c"
              :class="['color-swatch', { selected: newTagForm.color === c }]"
              :style="{ background: c }"
              @click="newTagForm.color = c"
            ></span>
          </div>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="tagDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="createTag">创建</el-button>
      </div>
    </el-dialog>

    <!-- 管理分组弹框 -->
    <el-dialog
      title="管理分组"
      :visible.sync="catManageVisible"
      width="480px"
      :close-on-click-modal="false"
      append-to-body
    >
      <div class="cat-manage-list">
        <div v-for="cat in categories" :key="cat.id" class="cat-manage-row">
          <span class="cm-dot" :style="{ background: cat.color }"></span>
          <span class="cm-name" v-if="catEditId !== cat.id">{{
            cat.name
          }}</span>
          <el-input
            v-else
            v-model="catEditName"
            size="mini"
            class="cm-input"
            @keyup.enter.native="saveEditCategory(cat)"
          ></el-input>
          <span class="cm-actions">
            <el-button
              type="text"
              size="mini"
              icon="el-icon-edit"
              @click="startEditCategory(cat)"
            ></el-button>
            <el-button
              type="text"
              size="mini"
              icon="el-icon-delete"
              @click="deleteCategory(cat)"
            ></el-button>
          </span>
        </div>
        <div v-if="categories.length === 0" class="cm-empty">
          暂无分组，点击下方按钮创建
        </div>
      </div>
      <div class="cat-manage-add" v-if="!catEditId">
        <el-input
          v-model="newCatName"
          size="small"
          placeholder="新分组名称"
          class="cm-add-input"
          @keyup.enter.native="addCategory"
        ></el-input>
        <div class="color-palette" style="margin-top: 8px">
          <span
            v-for="c in colorPalette"
            :key="c"
            :class="['color-swatch', { selected: newCatColor === c }]"
            :style="{ background: c }"
            @click="newCatColor = c"
          ></span>
        </div>
        <el-button
          type="primary"
          size="small"
          @click="addCategory"
          style="margin-top: 8px"
          >添加</el-button
        >
      </div>
      <div slot="footer">
        <el-button @click="catManageVisible = false">关闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { todoApi, tagApi, categoryApi, subtaskApi } from '../api';
import { mapState, mapGetters, mapActions } from 'vuex';
import { parseChineseDate as parseDate, formatDateTime as fmtDateTime, formatDate as fmtDate } from '../utils/dateParser';

const COLOR_PALETTE = [
  '#667eea',
  '#e8a040',
  '#5bc87a',
  '#f06060',
  '#60c0d8',
  '#d060d0',
  '#e0c040',
  '#80a860',
  '#c88060',
  '#6088c8',
  '#c0a040',
  '#a0a0a0',
];

export default {
  name: 'TodoList',
  data() {
    return {
      modalVisible: false,
      modalTitle: '添加待办',
      filterStatus: 'all',
      todoForm: {
        id: null,
        title: '',
        description: '',
        priority: 2,
        categoryId: null,
        tagIds: [],
        dueDate: null,
      },
      loading: false,
      tagDialogVisible: false,
      newTagForm: { name: '', color: '#e8a040' },
      colorPalette: COLOR_PALETTE,
      searchKeyword: '',
      sortBy: '',
      sortOrder: 'desc',
      // 分类筛选和管理
      categoryFilter: 'all',
      catManageVisible: false,
      newCatName: '',
      newCatColor: '#667eea',
      catEditId: null,
      catEditName: '',
      // 分页
      currentPage: 1,
      pageSize: 20,
      total: 0,
      // 各状态总数（跨分页）
      counts: { all: 0, pending: 0, completed: 0, upcoming: 0 },
      // 子任务
      subtaskList: [],
      newSubtaskTitle: '',
      loadedSubtasks: false,
    };
  },
  computed: {
    ...mapState(['user', 'categories', 'tags', 'selectedCategoryId']),
    ...mapGetters(['todos', 'pendingTodos', 'completedTodos']),
    allTags() {
      return this.tags;
    },
    filteredTodos() {
      // 状态筛选已由服务端处理，这里直接返回store中的数据
      return this.todos;
    },
    completedSubtaskCount() {
      return this.subtaskList.filter(s => s.isCompleted === 1).length;
    },
    subtaskPercent() {
      if (this.subtaskList.length === 0) return 0;
      return Math.round((this.completedSubtaskCount / this.subtaskList.length) * 100);
    },
  },
  watch: {
    selectedCategoryId() {
      this.currentPage = 1;
      this.loadTodos();
    },
    filterStatus() {
      this.currentPage = 1;
      this.loadTodos();
    },
    '$route.query.filter'(val) {
      if (val === 'upcoming') {
        this.filterStatus = 'upcoming';
        this.$router.replace({ query: {} }).catch(() => {});
      }
    },
    '$route.query.editId'(val) {
      if (val) {
        this.filterStatus = 'all';
        this.currentPage = 1;
        this.openEditById(val);
      }
    },
  },
  mounted() {
    // 页面刷新时仅恢复用户状态，不调用接口
    const saved = localStorage.getItem('pixelTodoUser');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        this.$store.commit('SET_USER', data.user);
        this.$store.commit('SET_TOKEN', data.token);
      } catch (e) {
        // ignore
      }
    }
    // 从提醒弹框跳转过来（一次性信号，用完即清）
    if (this.$route.query.filter === 'upcoming') {
      this.filterStatus = 'upcoming';
      this.$router.replace({ query: {} }).catch(() => {});
    }
    // 首次加载时调用查询接口
    if (this.user) {
      this.loadTodos();
      this.loadCounts();
    }
  },
  // keep-alive 缓存时，离开页面自动关闭弹窗防止遮罩残留
  deactivated() {
    this.modalVisible = false;
    this.tagDialogVisible = false;
    this.catManageVisible = false;
  },
  methods: {
    ...mapActions(['setTodos', 'addTodo', 'updateTodo', 'deleteTodo']),
    getCategoryName(categoryId) {
      const cat = this.categories.find((c) => c.id === categoryId);
      return cat ? cat.name : '-';
    },
    getCategoryColor(categoryId) {
      const cat = this.categories.find((c) => c.id === categoryId);
      return cat ? cat.color : '#ccc';
    },
    async loadTodos() {
      if (!this.user) {
        this.$message.warning('请先登录');
        return;
      }
      try {
        const params = {
          page: this.currentPage,
          size: this.pageSize,
        };
        if (
          this.selectedCategoryId &&
          this.selectedCategoryId !== 'UNCATEGORIZED'
        ) {
          params.categoryId = this.selectedCategoryId;
        }
        if (this.searchKeyword) {
          params.keyword = this.searchKeyword;
        }
        if (this.sortBy) {
          params.sortBy = this.sortBy;
          params.sortOrder = this.sortOrder;
        }

        // 服务端按状态筛选
        let result;
        if (this.filterStatus === 'upcoming') {
          params.upcomingDays = 3;
          result = await todoApi.list(params);
        } else if (this.filterStatus === 0) {
          result = await todoApi.listByStatus(0, params);
        } else if (this.filterStatus === 1) {
          result = await todoApi.listByStatus(1, params);
        } else {
          result = await todoApi.list(params);
        }

        if (result.code === 200) {
          let list =
            result.data.records || result.data.content || result.data || [];
          // Client-side filter for uncategorized
          if (this.selectedCategoryId === 'UNCATEGORIZED') {
            list = list.filter((t) => !t.categoryId);
          }
          this.total = result.data.total || list.length;
          await this.setTodos(list);
        } else {
          this.$message.error(result.message || '查询失败');
        }
      } catch (error) {
        this.$message.error('加载待办列表失败');
      }
    },
    openAddModal() {
      this.modalTitle = '添加待办';
      this.todoForm = {
        id: null,
        title: '',
        description: '',
        priority: 2,
        categoryId: null,
        tagIds: [],
        dueDate: null,
      };
      this.subtaskList = [];
      this.newSubtaskTitle = '';
      this.modalVisible = true;
    },
    openEditById(id) {
      // 清除 query 参数防止重复触发
      this.$router.replace({ query: {} }).catch(() => {});
      // 在已加载的列表中查找
      const todo = this.todos.find(t => t.id === id);
      if (todo) {
        this.openEditModal(todo);
      } else {
        // 不在当前列表，切换为全部筛选后加载再找
        this.$message.info('正在定位待办...');
        this.filterStatus = 'all';
        this.currentPage = 1;
        this.$nextTick(() => {
          this.loadTodos().then(() => {
            const t = this.todos.find(td => td.id === id);
            if (t) {
              this.openEditModal(t);
            } else {
              this.$message.warning('未找到该待办，可能已被删除');
            }
          });
        });
      }
    },
    async openEditModal(todo) {
      this.modalTitle = '编辑待办';
      this.todoForm = {
        id: todo.id,
        title: todo.title,
        description: todo.description || '',
        priority: todo.priority || 2,
        categoryId: todo.categoryId || null,
        tagIds: (todo.tags || []).map((t) => t.id),
        dueDate: todo.dueDate ? new Date(todo.dueDate) : null,
      };
      this.modalVisible = true;
      // 先从列表数据中读子任务，没有则从 API 拉取
      let subtasks = todo.subtasks || [];
      if (subtasks.length === 0) {
        try {
          const res = await subtaskApi.list(todo.id);
          if (res.code === 200 && res.data) {
            subtasks = res.data;
          }
        } catch (e) {
          subtasks = [];
        }
      }
      this.subtaskList = subtasks.map(st => ({
        ...st,
        _key: st.id || ('new_' + Date.now()),
        _editing: false,
        _editTitle: st.title,
      }));
      this.newSubtaskTitle = '';
    },

    // ===== 子任务操作 =====
    addSubtask() {
      const title = this.newSubtaskTitle.trim();
      if (!title) return;
      const st = {
        _key: 'new_' + Date.now(),
        todoId: this.todoForm.id,
        title: title,
        isCompleted: 0,
        sortOrder: this.subtaskList.length,
        _editing: false,
        _editTitle: title,
      };
      this.subtaskList.push(st);
      this.newSubtaskTitle = '';
    },
    removeSubtask(idx) {
      this.subtaskList.splice(idx, 1);
    },
    toggleSubtask(st) {
      st.isCompleted = st.isCompleted === 1 ? 0 : 1;
    },
    startEditSubtask(st) {
      st._editing = true;
      st._editTitle = st.title;
    },
    saveSubtaskEdit(st) {
      st._editing = false;
      if (st._editTitle.trim()) {
        st.title = st._editTitle.trim();
      }
    },

    // ===== 智能识别 =====
    onTitleInput() {
      const text = this.todoForm.title;
      if (!text || text.length < 2) return;
      if (this.todoForm.id && this.todoForm.dueDate) return;

      const parsed = parseDate(text);
      if (parsed) {
        if (!this.todoForm.id) {
          this.todoForm.dueDate = parsed.date;
        } else if (!this.todoForm.dueDate) {
          this.todoForm.dueDate = parsed.date;
        }
        this.$nextTick(() => {
          const picker = this.$refs.dueDatePicker;
          if (picker && picker.handleClose) {
            picker.handleClose();
          }
        });
      }
    },
    async saveTodo() {
      if (!this.todoForm.title.trim()) {
        this.$message.warning('请输入标题');
        return;
      }

      const data = {
        userId: this.user.id,
        title: this.todoForm.title,
        description: this.todoForm.description,
        priority: this.todoForm.priority,
        categoryId: this.todoForm.categoryId || null,
        tagIds: this.todoForm.tagIds || [],
        dueDate: this.todoForm.dueDate
          ? this.formatDateTime(this.todoForm.dueDate)
          : null,
      };

      try {
        let result;
        if (this.todoForm.id) {
          result = await todoApi.update(this.todoForm.id, data);
        } else {
          result = await todoApi.create(data);
        }

        if (result.code === 200) {
          const todoId = result.data.id || this.todoForm.id;
          // 同步子任务
          await this.syncSubtasks(todoId);
          this.$message.success(this.todoForm.id ? '更新成功' : '添加成功');
          this.modalVisible = false;
          await this.loadTodos();
          this.loadCounts();
        } else {
          this.$message.error(result.message || '操作失败');
        }
      } catch (error) {
        this.$message.error('网络错误');
      }
    },
    async syncSubtasks(todoId) {
      try {
        // 删掉服务端已有的所有子任务（全量替换，避免复杂的 diff）
        const existingRes = await subtaskApi.list(todoId);
        if (existingRes.code === 200 && existingRes.data) {
          for (const s of existingRes.data) {
            await subtaskApi.delete(s.id).catch(() => {});
          }
        }

        // 重新创建当前子任务列表
        for (let i = 0; i < this.subtaskList.length; i++) {
          const st = this.subtaskList[i];
          const data = {
            todoId: todoId,
            title: st.title,
            isCompleted: st.isCompleted || 0,
            sortOrder: i,
          };
          await subtaskApi.create(data);
        }
      } catch (e) {
        console.error('子任务同步失败:', e);
        this.$message.warning('子任务保存失败，请重试');
      }
    },

    // ===== 标签弹框 =====
    openAddTagDialog() {
      this.newTagForm = { name: '', color: '#e8a040' };
      this.tagDialogVisible = true;
    },
    async createTag() {
      if (!this.newTagForm.name) {
        this.$message.warning('请输入标签名称');
        return;
      }
      try {
        const result = await tagApi.create({
          name: this.newTagForm.name,
          color: this.newTagForm.color,
        });
        if (result.code === 200) {
          this.$store.commit('ADD_TAG', result.data);
          this.tagDialogVisible = false;
          this.$message.success('标签创建成功');
        }
      } catch (e) {
        this.$message.error('创建失败');
      }
    },

    // ===== 分页 =====
    handlePageChange(page) {
      this.currentPage = page;
      this.loadTodos();
    },
    handleSizeChange(size) {
      this.pageSize = size;
      this.currentPage = 1;
      this.loadTodos();
    },
    async loadCounts() {
      try {
        const [allRes, pendingRes, completedRes, upcomingRes] = await Promise.all([
          todoApi.list({ page: 1, size: 1 }),
          todoApi.listByStatus(0, { page: 1, size: 1 }),
          todoApi.listByStatus(1, { page: 1, size: 1 }),
          todoApi.list({ page: 1, size: 1, upcomingDays: 3 }),
        ]);
        this.counts.all = (allRes.code === 200 && allRes.data) ? (allRes.data.total || 0) : 0;
        this.counts.pending = (pendingRes.code === 200 && pendingRes.data) ? (pendingRes.data.total || 0) : 0;
        this.counts.completed = (completedRes.code === 200 && completedRes.data) ? (completedRes.data.total || 0) : 0;
        this.counts.upcoming = (upcomingRes.code === 200 && upcomingRes.data) ? (upcomingRes.data.total || 0) : 0;
      } catch (e) { /* ignore */ }
    },

    // ===== 排序 =====
    onSortChange() {
      this.currentPage = 1;
      this.loadTodos();
    },
    toggleSortOrder() {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
      this.currentPage = 1;
      this.loadTodos();
    },

    // ===== 搜索 =====
    onSearchBlur() {
      this.currentPage = 1;
      this.loadTodos();
    },
    onSearchClear() {
      this.searchKeyword = '';
      this.currentPage = 1;
      this.loadTodos();
    },

    // ===== 分类筛选与管理 =====
    onCategoryFilterChange(val) {
      this.$store.commit('SET_SELECTED_CATEGORY', val === 'all' ? null : val);
    },
    openAddCategoryDialog() {
      this.newCatName = '';
      this.newCatColor = '#667eea';
      this.catEditId = null;
      this.catManageVisible = true;
    },
    async addCategory() {
      if (!this.newCatName) {
        this.$message.warning('请输入分组名称');
        return;
      }
      try {
        const result = await categoryApi.create({
          name: this.newCatName,
          color: this.newCatColor,
        });
        if (result.code === 200) {
          this.$store.commit('ADD_CATEGORY', result.data);
          this.newCatName = '';
          this.newCatColor = '#667eea';
          this.$message.success('分组创建成功');
        }
      } catch (e) {
        this.$message.error('创建失败');
      }
    },
    startEditCategory(cat) {
      this.catEditId = cat.id;
      this.catEditName = cat.name;
    },
    async saveEditCategory(cat) {
      if (!this.catEditName) return;
      try {
        const result = await categoryApi.update(cat.id, {
          name: this.catEditName,
          color: cat.color,
        });
        if (result.code === 200) {
          this.$store.commit('UPDATE_CATEGORY', result.data);
          this.catEditId = null;
        }
      } catch (e) {
        this.$message.error('修改失败');
      }
    },
    async deleteCategory(cat) {
      this.$confirm(
        `确定删除分组「${cat.name}」？分组下的待办将变为「未分类」。`,
        '提示',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
        },
      )
        .then(async () => {
          try {
            const result = await categoryApi.delete(cat.id);
            if (result.code === 200) {
              this.$store.commit('DELETE_CATEGORY', cat.id);
              if (this.selectedCategoryId === cat.id) {
                this.$store.commit('SET_SELECTED_CATEGORY', null);
                this.categoryFilter = 'all';
              }
              this.$message.success('删除成功');
            }
          } catch (e) {
            this.$message.error('删除失败');
          }
        })
        .catch(() => {});
    },
    async toggleTodo(todo) {
      try {
        const result = await todoApi.toggleComplete(todo.id);
        if (result.code === 200) {
          await this.updateTodo(result.data);
          this.$message.success('状态已更新');
          this.loadCounts();
        } else {
          this.$message.error('操作失败');
        }
      } catch (error) {
        this.$message.error('网络错误');
      }
    },
    async deleteTodo(todo) {
      this.$confirm('确定要删除这个待办吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
      })
        .then(async () => {
          try {
            const result = await todoApi.delete(todo.id);
            if (result.code === 200) {
              this.$store.commit('DELETE_TODO', todo.id);
              this.$message.success('删除成功');
              this.loadCounts();
            } else {
              this.$message.error('删除失败');
            }
          } catch (error) {
            this.$message.error('网络错误');
          }
        })
        .catch(() => {});
    },
    getPriorityText(priority) {
      switch (priority) {
        case 1:
          return '低';
        case 2:
          return '中';
        case 3:
          return '高';
        default:
          return '中';
      }
    },
    getPriorityType(priority) {
      switch (priority) {
        case 1:
          return 'success';
        case 2:
          return 'warning';
        case 3:
          return 'danger';
        default:
          return 'warning';
      }
    },
    formatDate(dateStr) {
      return fmtDate(dateStr);
    },
    formatDateTime(date) {
      return fmtDateTime(date);
    },
  },
};
</script>

<style scoped>
.todo-container {
  padding: 20px 32px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

/* ===== 像素风格筛选标签 ===== */
.filter-tabs {
  display: flex;
  gap: 0;
  background: #fff;
  border: 3px solid #d0d0e0;
  box-shadow: 4px 4px 0 #b0b0cc;
  overflow: hidden;
}

.filter-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  border: none;
  background: transparent;
  color: #8888aa;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.15s;
  font-family: 'Courier New', monospace;
  position: relative;
}

.filter-tab:not(:last-child) {
  border-right: 2px solid #e8e8f0;
}

.filter-tab:hover {
  background: #f0f0ff;
  color: #5566cc;
}

.filter-tab.active {
  background: #667eea;
  color: #fff;
  box-shadow: inset 0 -3px 0 #4a5ec8;
}

.filter-tab.upcoming.active {
  background: #e8a040;
  box-shadow: inset 0 -3px 0 #c87818;
}

.filter-tab .tab-icon {
  font-size: 16px;
}

.toolbar-center {
  display: flex;
  align-items: center;
  gap: 8px;
}

.category-filter {
  width: 170px;
}

.manage-cat-btn {
  font-weight: bold;
  color: #888;
  font-size: 12px;
  white-space: nowrap;
}

.manage-cat-btn:hover {
  color: #667eea;
}

.sort-select {
  width: 130px;
}

.sort-order-btn {
  font-size: 16px;
  font-weight: bold;
  color: #888;
  padding: 0 4px;
}

.sort-order-btn:hover {
  color: #667eea;
}

.search-input {
  width: 200px;
}

.toolbar-right {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.toolbar-right >>> .search-input .el-input__inner {
  border: 2px solid #d0c8b8;
  background: #fffef9;
}

.toolbar-right >>> .el-button {
  border: 3px solid;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  box-shadow: 3px 3px 0;
  transition: all 0.15s;
}

.toolbar-right >>> .el-button--primary {
  background: #667eea;
  border-color: #4a5ec8;
  box-shadow: 3px 3px 0 #4a5ec8;
  color: #fff;
}

.toolbar-right >>> .el-button--primary:hover {
  background: #7b8ff5;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #4a5ec8;
}

/* ===== 像素风格统计卡片 ===== */
.stats-card {
  display: flex;
  gap: 16px;
  margin-bottom: 20px;
}

.stat-item {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: #fff;
  border: 3px solid #d8d8e8;
  box-shadow: 4px 4px 0 #c0c0d8;
  cursor: pointer;
  transition: all 0.15s;
  user-select: none;
}

.stat-item:hover {
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #c0c0d8;
}

.stat-item.active {
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #b0b0cc;
}

.stat-item.total {
  border-color: #b8b8e0;
}

.stat-item.total.active {
  border-color: #667eea;
  box-shadow: 4px 4px 0 #4a5ec8;
  background: #f5f5ff;
}

.stat-item.pending {
  border-color: #f0c878;
}

.stat-item.pending.active {
  border-color: #f0a030;
  box-shadow: 4px 4px 0 #c87818;
  background: #fffaf0;
}

.stat-item.completed {
  border-color: #80c890;
}

.stat-item.completed.active {
  border-color: #40a860;
  box-shadow: 4px 4px 0 #207840;
  background: #f5fff5;
}

.stat-item.upcoming {
  border-color: #f0a860;
}

.stat-item.upcoming.active {
  border-color: #e8a040;
  box-shadow: 4px 4px 0 #c87818;
  background: #fff8f0;
}

.stat-icon-box {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3px solid;
  flex-shrink: 0;
  image-rendering: pixelated;
}

.stat-icon-box.total {
  background: linear-gradient(135deg, #e8e8ff 0%, #d0d0ff 100%);
  border-color: #b8b8e0;
}

.stat-icon-box.pending {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b0 100%);
  border-color: #f0c878;
}

.stat-icon-box.completed {
  background: linear-gradient(135deg, #e8ffe8 0%, #c0f0c8 100%);
  border-color: #80c890;
}

.stat-icon-box.urgent {
  background: linear-gradient(135deg, #fff0e0 0%, #ffe0c0 100%);
  border-color: #f0a860;
}

.stat-emoji {
  font-size: 28px;
  line-height: 1;
}

.stat-info {
  flex: 1;
  min-width: 0;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
  color: #333366;
  font-family: 'Courier New', monospace;
  line-height: 1.1;
}

.stat-label {
  font-size: 13px;
  color: #8888aa;
  margin-top: 2px;
  font-family: 'Courier New', monospace;
}

/* ===== 表格卡片 ===== */
.todo-list-card {
  min-height: 400px;
  background: #fffef9;
  border: 3px solid #d8d0c8;
  box-shadow: 4px 4px 0 #c0b898;
}

.todo-list-card >>> .el-card__body {
  padding: 0;
}

/* ===== 表格 ===== */
.todo-list-card >>> .el-table {
  font-family: 'Microsoft YaHei', sans-serif;
}

.todo-list-card >>> .el-table th {
  background: #f5f0e8;
  color: #5b4ae0;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  border-bottom: 3px solid #d8d0c8;
}

.todo-list-card >>> .el-table--border {
  border: none;
}

.todo-list-card >>> .el-table td {
  border-bottom: 1px solid #f0e8d8;
}

.todo-list-card >>> .el-table__body tr:hover > td {
  background: #fdf8f0;
}

/* 表格操作按钮 */
.todo-list-card >>> .el-button--text {
  color: #667eea;
  font-weight: bold;
  padding: 4px 6px;
  margin-left: 0;
  border: 2px solid transparent;
  transition: all 0.15s;
  white-space: nowrap;
}

.todo-list-card >>> .el-button--text:hover {
  background: #f0f0ff;
  border-color: #d0d0f0;
  color: #4a5ec8;
}

/* ===== 弹框 ===== */
.todo-container >>> .el-dialog {
  background: #fffef9;
  border: 4px solid #d0c8b8;
  box-shadow: 8px 8px 0 #c0b898;
}

.todo-container >>> .el-dialog__header {
  background: linear-gradient(135deg, #667eea 0%, #8b5cf6 100%);
  padding: 16px 20px;
  border-bottom: 3px solid #4a3ec8;
}

.todo-container >>> .el-dialog__title {
  color: #fff;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  font-size: 18px;
}

.todo-container >>> .el-dialog__headerbtn .el-dialog__close {
  color: #fff;
  font-weight: bold;
  font-size: 20px;
}

.todo-container >>> .el-dialog__body {
  padding: 24px 20px;
}

.todo-container >>> .el-dialog__footer {
  padding: 12px 20px 20px;
}

/* 弹框内按钮 */
.dialog-footer {
  text-align: right;
}

.todo-container >>> .el-dialog__footer .el-button {
  border: 3px solid;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  box-shadow: 3px 3px 0;
  transition: all 0.15s;
}

.todo-container >>> .el-dialog__footer .el-button--primary {
  background: #667eea;
  border-color: #4a5ec8;
  box-shadow: 3px 3px 0 #4a5ec8;
  color: #fff;
}

.todo-container >>> .el-dialog__footer .el-button--primary:hover {
  background: #7b8ff5;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #4a5ec8;
}

.todo-container >>> .el-dialog__footer .el-button--default {
  background: #fff;
  border-color: #b0b0cc;
  box-shadow: 3px 3px 0 #b0b0cc;
  color: #666;
}

.todo-container >>> .el-dialog__footer .el-button--default:hover {
  background: #f5f5ff;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #b0b0cc;
}

/* 弹框内表单 */
.todo-container >>> .el-input__inner {
  border: 2px solid #d0c8b8;
  background: #fffef9;
}

.todo-container >>> .el-input__inner:focus {
  border-color: #667eea;
}

.todo-container >>> .el-textarea__inner {
  border: 2px solid #d0c8b8;
  background: #fffef9;
}

.todo-container >>> .el-textarea__inner:focus {
  border-color: #667eea;
}

.todo-container >>> .el-select .el-input__inner {
  border: 2px solid #d0c8b8;
}

/* ===== 标签色块 ===== */
.tag-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tag-chip {
  display: inline-block;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: bold;
  color: #fff;
  font-family: 'Courier New', monospace;
  border: 2px solid rgba(0, 0, 0, 0.15);
  white-space: nowrap;
}

.cat-badge {
  display: inline-block;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: bold;
  color: #555;
  font-family: 'Courier New', monospace;
  border: 2px solid;
  background: #fafafa;
}

.inline-dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  vertical-align: middle;
  border: 1px solid rgba(0, 0, 0, 0.15);
}

/* 色块选择器（标签弹框内复用） */
.color-palette {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.color-swatch {
  width: 28px;
  height: 28px;
  cursor: pointer;
  border: 3px solid transparent;
  transition: all 0.12s;
}

.color-swatch:hover {
  border-color: rgba(0, 0, 0, 0.3);
  transform: scale(1.15);
}

.color-swatch.selected {
  border-color: #333;
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.3);
}

/* ===== 分组管理弹框 ===== */
.cat-manage-list {
  max-height: 260px;
  overflow-y: auto;
  margin-bottom: 12px;
}

.cat-manage-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 4px;
  border-bottom: 1px solid #f0e8d8;
}

.cm-dot {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  border: 2px solid rgba(0, 0, 0, 0.15);
}

.cm-name {
  flex: 1;
  font-weight: bold;
  color: #555;
  font-family: 'Courier New', monospace;
}

.cm-input {
  flex: 1;
}

.cm-actions {
  flex-shrink: 0;
  display: flex;
  gap: 2px;
}

.cm-empty {
  text-align: center;
  color: #aaa;
  padding: 24px;
  font-family: 'Courier New', monospace;
}

.cat-manage-add {
  border-top: 2px solid #e8e0d8;
  padding-top: 12px;
}

.cm-add-input {
  width: 100%;
}

/* ===== 已完成文字样式 ===== */
.completed {
  text-decoration: line-through;
  color: #aaa;
}

/* ===== 分页 ===== */
.pagination-wrapper {
  display: flex;
  justify-content: center;
  padding: 20px 0;
  background: #fffef9;
}

.pagination-wrapper >>> .el-pagination {
  font-family: 'Courier New', monospace;
}

.pagination-wrapper >>> .el-pagination .number {
  border: 2px solid #d8d0c8;
  background: #fffef9;
  font-weight: bold;
}

.pagination-wrapper >>> .el-pagination .number.active {
  background: #667eea;
  border-color: #4a5ec8;
  color: #fff;
}

.pagination-wrapper >>> .el-pagination .btn-prev,
.pagination-wrapper >>> .el-pagination .btn-next {
  border: 2px solid #d8d0c8;
  background: #fffef9;
}

.pagination-wrapper >>> .el-select .el-input__inner {
  border: 2px solid #d0c8b8;
}

/* ===== 空状态 ===== */
.empty-state {
  padding: 40px;
}

/* ===== messagebox 确认框 ===== */
.todo-container >>> .el-message-box {
  background: #fffef9;
  border: 4px solid #d0c8b8;
  box-shadow: 8px 8px 0 #c0b898;
}

.todo-container >>> .el-message-box__headerbtn {
  color: #888;
}

/* ===== 子任务 ===== */
.subtask-section {
  background: #fafaf5;
  border: 2px solid #e8e0d8;
  padding: 12px;
}
.subtask-progress {
  margin-bottom: 10px;
}
.progress-text {
  font-size: 12px; font-weight: bold; color: #555;
  font-family: 'Courier New', monospace; margin-bottom: 4px;
}
.progress-bar {
  height: 8px; background: #e8e0d8;
  border: 2px solid #d0c8b8;
}
.progress-fill {
  height: 100%; background: linear-gradient(90deg, #5bc87a, #667eea);
  transition: width 0.3s;
}
.subtask-row {
  display: flex; align-items: center; gap: 6px;
  padding: 4px 0;
}
.subtask-row .el-checkbox { margin: 0; }
.subtask-title {
  flex: 1; font-size: 13px; color: #333; cursor: default;
}
.subtask-title.done { text-decoration: line-through; color: #aaa; }
.subtask-input { flex: 1; }
.subtask-add { margin-top: 8px; }
</style>
