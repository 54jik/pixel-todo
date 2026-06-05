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
import { getWeekStart, isSameDay, toDateStr } from '../../utils/dateParser';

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
