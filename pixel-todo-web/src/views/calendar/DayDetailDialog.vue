<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="visible"
    width="520px"
    :close-on-click-modal="false"
    @close="$emit('close')"
  >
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
