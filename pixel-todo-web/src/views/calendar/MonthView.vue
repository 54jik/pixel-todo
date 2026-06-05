<template>
  <div class="month-view">
    <div class="weekday-row">
      <span v-for="w in weekLabels" :key="w" class="weekday-cell">{{ w }}</span>
    </div>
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
import { isSameDay, toDateStr } from '../../utils/dateParser';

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
      const startDayOfWeek = firstDay.getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const today = new Date();
      const cells = [];

      const prevMonthDays = new Date(year, month, 0).getDate();
      for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const d = new Date(year, month - 1, prevMonthDays - i);
        cells.push({ date: d, day: prevMonthDays - i, isOtherMonth: true, isToday: false, count: 0 });
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month, day);
        cells.push({ date: d, day, isOtherMonth: false, isToday: isSameDay(d, today), count: 0 });
      }

      const remaining = 42 - cells.length;
      for (let i = 1; i <= remaining; i++) {
        const d = new Date(year, month + 1, i);
        cells.push({ date: d, day: i, isOtherMonth: true, isToday: false, count: 0 });
      }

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
