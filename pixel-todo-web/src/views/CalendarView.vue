<template>
  <div class="calendar-container">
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
      dialogVisible: false,
      selectedDate: null,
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
  // keep-alive 缓存时，离开页面自动关闭弹窗防止遮罩残留
  deactivated() {
    this.dialogVisible = false;
    this.showDatePicker = false;
  },
  methods: {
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

    async loadCalendarData() {
      if (!this.user) return;
      this.loading = true;
      this.errorMsg = '';
      try {
        let start, end;
        if (this.activeTab === 'today') {
          start = getMonthStart(this.currentDate);
          end = getMonthEnd(this.currentDate);
        } else if (this.activeTab === 'week') {
          start = getWeekStart(this.currentDate);
          end = getWeekEnd(this.currentDate);
        } else {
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

    onDayClick(date) {
      this.selectedDate = date;
      this.dialogVisible = true;
    },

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
      this.$router.push({ path: '/todos', query: { editId: todo.id } }).catch(() => {});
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

    onTabDragOver(e) {
      e.dataTransfer.dropEffect = 'move';
    },
    onTabDrop(e, tabKey) {
      const todoId = e.dataTransfer.getData('text/todoId');
      if (todoId && tabKey !== 'today') {
        this.activeTab = tabKey;
        this.$message.info('请点击目标日期完成安排');
        this.dropPendingTodoId = todoId;
      }
    },
    handleChangeDate(todo) {
      this.activeTab = 'month';
      this.$message.info('请在日历上点击目标日期');
      this.dropPendingTodoId = todo.id;
    },
  },
  watch: {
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

.cal-tabs { display: flex; gap: 0; margin-bottom: 20px; }
.cal-tab {
  padding: 10px 24px; border: 3px solid #d0d0e0; font-weight: bold; font-size: 15px;
  font-family: 'Courier New', monospace; color: #8888aa; cursor: pointer;
  transition: all 0.15s; border-right: none; background: #fff;
}
.cal-tab:last-child { border-right: 3px solid #d0d0e0; }
.cal-tab:hover { background: #f0f0ff; color: #5566cc; }
.cal-tab.active { background: #667eea; color: #fff; border-color: #4a5ec8; }
.tab-icon { margin-right: 6px; }

.cal-body { min-height: 400px; }

/* Dialog pixel style */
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
