<template>
  <div class="placeholder-page">
    <div class="placeholder-card">
      <div class="placeholder-icon">📅</div>
      <h2>日历视图</h2>
      <p>待办与日历融合，支持拖拽调整</p>
      <p class="hint">月视图 / 周视图，一目了然</p>
      <el-tag type="info">即将上线</el-tag>
    </div>
  </div>
</template>

<script>
export default {
  name: 'CalendarView'
};
</script>

<style scoped>
.placeholder-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 56px);
  padding: 40px;
}
.placeholder-card {
  text-align: center;
  background: #fffef9;
  border: 3px solid #d8d0c8;
  box-shadow: 4px 4px 0 #c0b898;
  padding: 48px;
  max-width: 420px;
  width: 100%;
}
.placeholder-icon { font-size: 64px; margin-bottom: 16px; }
.placeholder-card h2 {
  font-family: 'Courier New', monospace;
  color: #5b4ae0;
  margin-bottom: 8px;
}
.placeholder-card p {
  color: #888;
  margin-bottom: 8px;
}
.hint {
  font-size: 13px;
  color: #aaa;
  font-style: italic;
}
</style>
