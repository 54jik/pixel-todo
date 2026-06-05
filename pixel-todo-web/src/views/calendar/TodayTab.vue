<template>
  <div class="today-tab">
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
import { parseChineseDate, formatDateTime, toDateStr } from '../../utils/dateParser';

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
