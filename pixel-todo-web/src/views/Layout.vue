<template>
  <el-container class="layout-container">
    <!-- 侧边栏 -->
    <el-aside width="220px" class="layout-aside">
      <div class="logo-section">
        <h2>像素待办</h2>
        <p>Pixel Todo</p>
      </div>
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        background-color="#fffef9"
        text-color="#666"
        active-text-color="#667eea"
        @select="handleMenuSelect"
      >
        <el-menu-item
          v-for="menu in menus"
          :key="menu.id"
          :index="menu.path"
        >
          <span class="menu-icon">{{ menu.icon }}</span>
          <span>{{ menu.name }}</span>
        </el-menu-item>
      </el-menu>

    </el-aside>

    <!-- 右侧主体 -->
    <el-container>
      <!-- 顶部导航 -->
      <el-header class="layout-header">
        <div class="header-left">
          <span class="page-title">{{ currentPageName }}</span>
        </div>
        <div class="header-right">
          <span v-if="weather" class="weather-info" :title="weather.desc">
            <span class="weather-emoji">{{ weatherIcon }}</span>
            <span class="weather-temp">{{ weather.temp }}°C</span>
            <span v-if="weather.city" class="weather-city">{{ weather.city }}</span>
          </span>
          <span class="user-info">
            <span class="user-avatar">{{ (user?.username || '?')[0].toUpperCase() }}</span>
            <span class="user-name">{{ user?.username }}</span>
          </span>
          <el-button type="text" @click="handleLogout">退出登录</el-button>
        </div>
      </el-header>

      <!-- 内容区 -->
      <el-main class="layout-main">
        <keep-alive>
          <router-view />
        </keep-alive>
      </el-main>
    </el-container>

    <!-- 到期提醒弹框 -->
    <transition name="remind-fade">
      <div v-if="showReminder" class="reminder-popup">
        <div class="reminder-header">
          <span>⏰ 即将到期的待办</span>
          <el-button type="text" class="reminder-close" @click="dismissReminder">✕</el-button>
        </div>
        <div class="reminder-body">
          <div v-for="todo in upcomingTodos" :key="todo.id" class="reminder-item">
            <span class="reminder-dot" :class="getUrgency(todo.dueDate)"></span>
            <span class="reminder-title">{{ todo.title }}</span>
            <span class="reminder-date">{{ formatRemindDate(todo.dueDate) }}</span>
          </div>
          <div v-if="upcomingTodos.length === 0" class="reminder-empty">暂无即将到期的待办 🎉</div>
        </div>
        <div class="reminder-footer" v-if="upcomingTodos.length > 0">
          <el-button type="primary" size="small" @click="goToTodos">查看所有快超期的待办</el-button>
        </div>
      </div>
    </transition>
  </el-container>
</template>

<script>
import { mapState } from 'vuex';
import { categoryApi, tagApi, todoApi, weatherApi } from '../api';

export default {
  name: 'Layout',
  data() {
    return {
      showReminder: false,
      upcomingTodos: [],
    };
  },
  computed: {
    ...mapState(['user', 'menus', 'weather']),
    weatherIcon() {
      if (!this.weather) return '';
      const c = this.weather.code;
      // WMO 天气码 → emoji
      if (c === 0 || c === 1) return '☀️';
      if (c === 2) return '⛅';
      if (c === 3) return '☁️';
      if (c === 45) return '🌫️';
      if (c === 48) return '🌫️';
      if (c >= 51 && c <= 55) return '🌧️';
      if (c >= 61 && c <= 65) return '🌧️';
      if (c >= 71 && c <= 75) return '❄️';
      if (c >= 80 && c <= 82) return '🌧️';
      if (c >= 85 && c <= 86) return '❄️';
      if (c >= 95 && c <= 99) return '⛈️';
      return '🌤️';
    },
    activeMenu() {
      return this.$route.path;
    },
    currentPageName() {
      const menu = this.menus.find(m => m.path === this.$route.path);
      return menu ? menu.name : '';
    }
  },
  mounted() {
    // 页面刷新时恢复菜单
    if (!this.menus || this.menus.length === 0) {
      const saved = localStorage.getItem('pixelTodoUser');
      if (saved) {
        try {
          const data = JSON.parse(saved);
          if (data.menus) {
            this.$store.commit('SET_MENUS', data.menus);
          }
        } catch (e) { /* ignore */ }
      }
    }
    this.loadCategories();
    this.loadTags();
    this.checkUpcoming();
    this.fetchWeather();
  },
  methods: {
    handleMenuSelect(path) {
      if (path !== this.$route.path) {
        this.$router.push(path);
      }
    },
    handleLogout() {
      sessionStorage.removeItem('pixelTodoReminderShown');
      this.$store.dispatch('logout');
      this.$router.push('/login');
    },

    async loadCategories() {
      try {
        const result = await categoryApi.list();
        if (result.code === 200) {
          this.$store.commit('SET_CATEGORIES', result.data || []);
        }
      } catch (e) { /* ignore */ }
    },
    async loadTags() {
      try {
        const result = await tagApi.list();
        if (result.code === 200) {
          this.$store.commit('SET_TAGS', result.data || []);
        }
      } catch (e) { /* ignore */ }
    },
    async checkUpcoming() {
      // 本次会话已经弹过提示，不再检查
      if (sessionStorage.getItem('pixelTodoReminderShown')) return;
      try {
        const result = await todoApi.upcoming();
        console.log('Upcoming check result:', result);
        if (result.code === 200 && result.data && result.data.length > 0) {
          this.upcomingTodos = result.data;
          this.showReminder = true;
          sessionStorage.setItem('pixelTodoReminderShown', '1');
        }
      } catch (e) {
        console.error('Upcoming check failed:', e);
      }
    },
    dismissReminder() {
      this.showReminder = false;
      sessionStorage.setItem('pixelTodoReminderShown', '1');
    },
    async fetchWeather() {
      const result = await weatherApi.current();
      if (result) {
        this.$store.commit('SET_WEATHER', result);
      }
    },
    goToTodos() {
      this.showReminder = false;
      this.$router.push({ path: '/todos', query: { filter: 'upcoming' } }).catch(() => {});
    },
    formatRemindDate(dateStr) {
      if (!dateStr) return '';
      const now = new Date();
      const due = new Date(dateStr);
      const diffMs = due - now;
      const diffH = Math.round(diffMs / 3600000);
      if (diffH < 0) return '已过期';
      if (diffH < 24) return `${diffH}小时后`;
      const diffD = Math.ceil(diffH / 24);
      return `${diffD}天后`;
    },
    getUrgency(dateStr) {
      if (!dateStr) return '';
      const now = new Date();
      const due = new Date(dateStr);
      const diffH = (due - now) / 3600000;
      if (diffH < 0) return 'overdue';
      if (diffH < 24) return 'urgent';
      return 'soon';
    },
  }
};
</script>

<style scoped>
.layout-container {
  min-height: 100vh;
}

/* ===== 侧边栏 ===== */
.layout-aside {
  background: #fffef9;
  border-right: 3px solid #d8d0c8;
  box-shadow: 3px 0 0 #c0b898;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.logo-section {
  text-align: center;
  padding: 20px 16px 16px;
  border-bottom: 3px solid #e8e0d8;
}

.logo-section h2 {
  margin: 0;
  font-size: 20px;
  color: #5b4ae0;
  font-family: 'Courier New', monospace;
  text-shadow: 2px 2px 0 #d8d0f0;
}

.logo-section p {
  margin: 4px 0 0;
  font-size: 12px;
  color: #a098c0;
  font-family: 'Courier New', monospace;
}

.sidebar-menu {
  border-right: none;
  flex: 1;
  padding-top: 8px;
}

.sidebar-menu >>> .el-menu-item {
  font-size: 15px;
  font-weight: bold;
  height: 48px;
  line-height: 48px;
  margin: 2px 8px;
  border: 2px solid transparent;
  border-radius: 0;
  font-family: 'Courier New', monospace;
  transition: all 0.15s;
}

.sidebar-menu >>> .el-menu-item:hover {
  background: #f0f0ff;
  border-color: #d0d0f0;
}

.sidebar-menu >>> .el-menu-item.is-active {
  background: #f0eeff;
  border: 2px solid #667eea;
  box-shadow: 3px 3px 0 #b8b8e0;
  color: #5b4ae0;
}

.menu-icon {
  margin-right: 8px;
  font-size: 16px;
}

/* ===== 顶部导航 ===== */
.layout-header {
  background: #fffef9;
  border-bottom: 3px solid #d8d0c8;
  box-shadow: 0 3px 0 #c0b898;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
  height: 56px;
}

.page-title {
  font-size: 18px;
  font-weight: bold;
  color: #5b4ae0;
  font-family: 'Courier New', monospace;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.weather-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  font-weight: bold;
  color: #555;
  padding: 4px 10px;
  background: #f8f6f0;
  border: 2px solid #e0d8c8;
  white-space: nowrap;
}

.weather-emoji {
  font-size: 18px;
  line-height: 1;
}

.weather-temp {
  color: #5b4ae0;
}

.weather-city {
  color: #999;
  margin-left: 2px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 6px;
  background: #f8f6f0;
  border: 2px solid #e0d8c8;
}

.user-avatar {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #8b5cf6 100%);
  color: #fff;
  font-size: 14px;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  border: 2px solid #4a5ec8;
  box-shadow: 2px 2px 0 #4a5ec8;
}

.user-name {
  font-size: 13px;
  font-weight: bold;
  color: #555;
  font-family: 'Courier New', monospace;
}

.header-right >>> .el-button--text {
  color: #667eea;
  font-weight: bold;
}

.header-right >>> .el-button--text:hover {
  background: #f0f0ff;
}

/* ===== 内容区 ===== */
.layout-main {
  background: #f5f0e8;
  padding: 0;
}

/* ===== 到期提醒弹框 ===== */
.reminder-popup {
  position: fixed;
  bottom: 24px;
  right: 24px;
  width: 340px;
  background: #fffef9;
  border: 3px solid #e8a040;
  box-shadow: 4px 4px 0 #c87818;
  z-index: 2000;
}

.reminder-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: linear-gradient(135deg, #e8a040 0%, #f0c040 100%);
  color: #fff;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  font-size: 15px;
}

.reminder-close {
  color: #fff;
  font-size: 16px;
  padding: 0 4px;
}

.reminder-body {
  max-height: 200px;
  overflow-y: auto;
  padding: 4px 0;
}

.reminder-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-bottom: 1px solid #f0e8d8;
}

.reminder-dot {
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border: 2px solid;
}

.reminder-dot.overdue {
  background: #f06060;
  border-color: #c03030;
}

.reminder-dot.urgent {
  background: #e8a040;
  border-color: #c87818;
}

.reminder-dot.soon {
  background: #60c0d8;
  border-color: #3088a0;
}

.reminder-title {
  flex: 1;
  font-size: 13px;
  font-weight: bold;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reminder-date {
  font-size: 12px;
  color: #999;
  font-family: 'Courier New', monospace;
  flex-shrink: 0;
}

.reminder-empty {
  text-align: center;
  padding: 20px;
  color: #aaa;
  font-size: 14px;
}

.reminder-footer {
  padding: 10px 16px;
  text-align: right;
  border-top: 1px solid #f0e8d8;
}

.reminder-footer >>> .el-button--primary {
  border: 2px solid #4a5ec8;
  box-shadow: 2px 2px 0 #4a5ec8;
  font-weight: bold;
  font-family: 'Courier New', monospace;
}

/* 弹出动画 */
.remind-fade-enter-active { transition: all 0.3s ease; }
.remind-fade-leave-active { transition: all 0.2s ease; }
.remind-fade-enter { opacity: 0; transform: translateY(20px); }
.remind-fade-leave-to { opacity: 0; transform: translateY(20px); }
</style>
