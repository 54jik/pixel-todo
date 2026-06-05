import Vue from 'vue';
import Vuex from 'vuex';

Vue.use(Vuex);

export default new Vuex.Store({
  state: {
    user: null,
    token: null,
    weather: null,
    todos: [],
    menus: [],
    categories: [],
    tags: [],
    selectedCategoryId: null
  },
  mutations: {
    SET_USER(state, user) {
      state.user = user;
    },
    SET_TOKEN(state, token) {
      state.token = token;
    },
    SET_TODOS(state, todos) {
      state.todos = todos;
    },
    SET_MENUS(state, menus) {
      state.menus = menus;
    },
    SET_WEATHER(state, weather) {
      state.weather = weather;
    },
    SET_CATEGORIES(state, categories) {
      state.categories = categories;
    },
    SET_TAGS(state, tags) {
      state.tags = tags;
    },
    SET_SELECTED_CATEGORY(state, categoryId) {
      state.selectedCategoryId = categoryId;
    },
    ADD_CATEGORY(state, category) {
      state.categories.push(category);
    },
    UPDATE_CATEGORY(state, category) {
      const idx = state.categories.findIndex(c => c.id === category.id);
      if (idx !== -1) state.categories.splice(idx, 1, category);
    },
    DELETE_CATEGORY(state, categoryId) {
      state.categories = state.categories.filter(c => c.id !== categoryId);
    },
    ADD_TAG(state, tag) {
      state.tags.push(tag);
    },
    DELETE_TAG(state, tagId) {
      state.tags = state.tags.filter(t => t.id !== tagId);
    },
    ADD_TODO(state, todo) {
      state.todos.unshift(todo);
    },
    UPDATE_TODO(state, todo) {
      const index = state.todos.findIndex(t => t.id === todo.id);
      if (index !== -1) {
        state.todos.splice(index, 1, todo);
      }
    },
    DELETE_TODO(state, todoId) {
      state.todos = state.todos.filter(t => t.id !== todoId);
    },
    LOGOUT(state) {
      state.user = null;
      state.token = null;
      state.todos = [];
      state.menus = [];
      state.categories = [];
      state.tags = [];
      state.selectedCategoryId = null;
    }
  },
  actions: {
    login({ commit }, data) {
      commit('SET_USER', data.user);
      commit('SET_TOKEN', data.token);
      commit('SET_MENUS', data.menus || []);
      localStorage.setItem('pixelTodoUser', JSON.stringify(data));
    },
    logout({ commit }) {
      commit('LOGOUT');
      localStorage.removeItem('pixelTodoUser');
    },
    setTodos({ commit }, todos) {
      commit('SET_TODOS', todos);
    },
    addTodo({ commit }, todo) {
      commit('ADD_TODO', todo);
    },
    updateTodo({ commit }, todo) {
      commit('UPDATE_TODO', todo);
    },
    deleteTodo({ commit }, todoId) {
      commit('DELETE_TODO', todoId);
    },
    setCategories({ commit }, categories) {
      commit('SET_CATEGORIES', categories);
    },
    setTags({ commit }, tags) {
      commit('SET_TAGS', tags);
    },
    setSelectedCategory({ commit }, categoryId) {
      commit('SET_SELECTED_CATEGORY', categoryId);
    }
  },
  getters: {
    user: state => state.user,
    token: state => state.token,
    todos: state => state.todos,
    pendingTodos: state => state.todos.filter(t => t.isCompleted === 0),
    completedTodos: state => state.todos.filter(t => t.isCompleted === 1),
    categories: state => state.categories,
    tags: state => state.tags,
    selectedCategoryId: state => state.selectedCategoryId,
    selectedCategoryName: state => {
      if (state.selectedCategoryId === null) return '全部';
      if (state.selectedCategoryId === 'UNCATEGORIZED') return '未分类';
      const cat = state.categories.find(c => c.id === state.selectedCategoryId);
      return cat ? cat.name : '全部';
    }
  }
});
