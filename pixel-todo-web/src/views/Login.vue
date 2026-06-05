<template>
  <div class="login-container">
    <div class="login-form">
      <div class="logo-section">
        <h1>像素待办</h1>
        <p>Pixel Todo</p>
      </div>
      
      <el-tabs v-model="activeTab" type="border-card">
        <el-tab-pane label="登录" name="login">
          <el-form :model="loginForm" ref="loginForm" label-width="80px" class="form">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="loginForm.username" placeholder="请输入用户名"></el-input>
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input type="password" v-model="loginForm.password" placeholder="请输入密码"></el-input>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleLogin" :loading="loading">登录</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        
        <el-tab-pane label="注册" name="register">
          <el-form :model="registerForm" ref="registerForm" label-width="80px" class="form">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="registerForm.username" placeholder="请输入用户名"></el-input>
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input type="password" v-model="registerForm.password" placeholder="请输入密码"></el-input>
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="registerForm.email" placeholder="请输入邮箱（可选）"></el-input>
            </el-form-item>
            <el-form-item>
              <el-button type="success" @click="handleRegister" :loading="loading">注册</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<script>
import { userApi } from '../api';
import { mapActions } from 'vuex';

export default {
  name: 'Login',
  data() {
    return {
      activeTab: 'login',
      loading: false,
      loginForm: {
        username: '',
        password: ''
      },
      registerForm: {
        username: '',
        password: '',
        email: ''
      }
    };
  },
  mounted() {
    const savedUser = localStorage.getItem('pixelTodoUser');
    if (savedUser) {
      this.$router.push('/todos');
    }
  },
  methods: {
    ...mapActions(['login']),
    async handleLogin() {
      if (!this.loginForm.username || !this.loginForm.password) {
        this.$message.warning('请输入用户名和密码');
        return;
      }
      
      this.loading = true;
      try {
        const result = await userApi.login(this.loginForm);
        if (result.code === 200) {
          await this.login(result.data);
          this.$message.success('登录成功');
          this.$router.push('/todos');
        } else {
          this.$message.error(result.message || '登录失败');
        }
      } catch (error) {
        this.$message.error('网络错误，请稍后重试');
      } finally {
        this.loading = false;
      }
    },
    async handleRegister() {
      if (!this.registerForm.username || !this.registerForm.password) {
        this.$message.warning('请输入用户名和密码');
        return;
      }
      
      this.loading = true;
      try {
        const result = await userApi.register(this.registerForm);
        if (result.code === 200) {
          this.$message.success('注册成功，请登录');
          this.activeTab = 'login';
          this.registerForm = { username: '', password: '', email: '' };
        } else {
          this.$message.error(result.message || '注册失败');
        }
      } catch (error) {
        this.$message.error('网络错误，请稍后重试');
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #a8d8ea 0%, #c3bef0 40%, #f7d9c4 100%);
  position: relative;
}

.login-form {
  width: 420px;
  background: #fffef9;
  border: 4px solid #d0c8b8;
  box-shadow: 8px 8px 0 #c0b898;
  padding: 30px;
}

.logo-section {
  text-align: center;
  margin-bottom: 24px;
}

.logo-section h1 {
  font-size: 32px;
  color: #5b4ae0;
  margin-bottom: 4px;
  font-family: 'Courier New', monospace;
  text-shadow: 2px 2px 0 #d8d0f0;
}

.logo-section p {
  color: #a098c0;
  font-size: 14px;
  font-family: 'Courier New', monospace;
}

.form {
  margin-top: 20px;
}

.login-form >>> .el-tabs__nav-wrap {
  background: #f5f0e8;
}

.login-form >>> .el-tabs__item {
  font-weight: bold;
  color: #8888aa;
}

.login-form >>> .el-tabs__item.is-active {
  color: #5b4ae0;
}

.login-form >>> .el-button {
  width: 100%;
  border: 3px solid;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  box-shadow: 3px 3px 0;
  transition: all 0.15s;
}

.login-form >>> .el-button--primary {
  background: #667eea;
  border-color: #4a5ec8;
  box-shadow: 3px 3px 0 #4a5ec8;
  color: #fff;
}

.login-form >>> .el-button--primary:hover {
  background: #7b8ff5;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #4a5ec8;
}

.login-form >>> .el-button--success {
  background: #5bc87a;
  border-color: #3aa858;
  box-shadow: 3px 3px 0 #3aa858;
  color: #fff;
}

.login-form >>> .el-button--success:hover {
  background: #6fd98a;
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #3aa858;
}

.login-form >>> .el-input__inner {
  border: 2px solid #d0c8b8;
  background: #fffef9;
}

.login-form >>> .el-input__inner:focus {
  border-color: #667eea;
}

.login-form >>> .el-form-item__label {
  font-weight: bold;
  color: #666;
}
</style>
