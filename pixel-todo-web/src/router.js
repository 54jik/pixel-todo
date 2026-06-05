import Vue from 'vue';
import Router from 'vue-router';
import Login from './views/Login.vue';
import Layout from './views/Layout.vue';
import TodoList from './views/TodoList.vue';
import SmartInput from './views/placeholder/SmartInput.vue';
import CalendarView from './views/CalendarView.vue';
import Pomodoro from './views/placeholder/Pomodoro.vue';
import Habits from './views/placeholder/Habits.vue';

Vue.use(Router);

const router = new Router({
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: Login
    },
    {
      path: '/',
      component: Layout,
      children: [
        { path: '', redirect: '/todos' },
        { path: 'todos', name: 'TodoList', component: TodoList },
        { path: 'smart-input', name: 'SmartInput', component: SmartInput },
        { path: 'calendar', name: 'CalendarView', component: CalendarView },
        { path: 'pomodoro', name: 'Pomodoro', component: Pomodoro },
        { path: 'habits', name: 'Habits', component: Habits }
      ]
    }
  ]
});

router.beforeEach((to, from, next) => {
  const saved = localStorage.getItem('pixelTodoUser');
  if (to.path === '/login') {
    if (saved) {
      next('/todos');
    } else {
      next();
    }
  } else {
    if (saved) {
      next();
    } else {
      next('/login');
    }
  }
});

export default router;
