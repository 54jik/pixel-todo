<template>
  <div class="smart-page">
    <div class="smart-card">
      <div class="smart-icon">🤖</div>
      <h2>智能快速添加</h2>
      <p class="smart-desc">输入自然语言，自动识别日期时间并创建待办</p>

      <el-input
        v-model="inputText"
        type="textarea"
        :rows="3"
        placeholder="例如：明天下午3点开会讨论项目进度 #高优先级"
        class="smart-textarea"
      ></el-input>

      <div class="smart-options" v-if="showOptions">
        <div class="opt-row">
          <span class="opt-label">📅 截止日期</span>
          <el-date-picker v-model="parsedDate" type="datetime"
            placeholder="选择截止日期" size="small" class="opt-picker">
          </el-date-picker>
        </div>
        <div class="opt-row">
          <span class="opt-label">⚡ 优先级</span>
          <el-select v-model="priorityValue" size="small" class="opt-select">
            <el-option label="低" :value="1"></el-option>
            <el-option label="中" :value="2"></el-option>
            <el-option label="高" :value="3"></el-option>
          </el-select>
        </div>
        <div class="opt-row">
          <span class="opt-label">📂 分组</span>
          <el-select v-model="selectedCategoryId" size="small" class="opt-select" clearable placeholder="选择分组">
            <el-option v-for="cat in categories" :key="cat.id" :label="cat.name" :value="cat.id"></el-option>
          </el-select>
        </div>
        <div class="opt-row">
          <span class="opt-label">🏷 标签</span>
          <el-select v-model="selectedTagIds" size="small" class="opt-select" multiple placeholder="选择标签">
            <el-option v-for="tag in allTags" :key="tag.id" :label="tag.name" :value="tag.id"></el-option>
          </el-select>
        </div>

        <el-button type="primary" class="confirm-btn" @click="confirmCreate" :loading="creating">
          确认创建
        </el-button>
      </div>

      <el-button v-else type="primary" class="smart-btn" @click="handleCreate"
        :disabled="!inputText.trim()">
        🚀 快速创建
      </el-button>
    </div>
  </div>
</template>

<script>
import { todoApi } from '../../api';
import { mapState } from 'vuex';

export default {
  name: 'SmartInput',
  data() {
    return {
      inputText: '',
      showOptions: false,
      parsedTitle: '',
      parsedDesc: '',
      parsedDate: null,
      priorityValue: 2,
      selectedCategoryId: null,
      selectedTagIds: [],
      creating: false,
    };
  },
  computed: {
    ...mapState(['user', 'categories', 'tags']),
    allTags() { return this.tags; },
  },
  mounted() {
    if (!this.user) {
      const saved = localStorage.getItem('pixelTodoUser');
      if (saved) {
        try {
          const data = JSON.parse(saved);
          this.$store.commit('SET_USER', data.user);
          this.$store.commit('SET_TOKEN', data.token);
        } catch (e) { /* ignore */ }
      }
    }
  },
  methods: {
    handleCreate() {
      try {
        if (!this.inputText.trim()) return;
        this.doParse(this.inputText);

        // 检查是否有实质待办内容
        const hasDate = !!this.parsedDate;
        const rawContent = this.parsedTitle + this.parsedDesc;
        // 去掉日期文本和时间关键词，看还剩多少实质性内容
        const timeWords = /(今天|明天|后天|大后天|昨天|前天|大前天|下周[一二三四五六日天]|下午|上午|晚上|中午|\d{1,2}点|[零一二两三四五六七八九十]点|半|分|月|日|号|天后|\d{4}[.\-\/]\d{1,2}[.\-\/]\d{1,2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)/g;
        const pureContent = rawContent.replace(timeWords, '').trim();
        const hasContent = pureContent.length >= 2;

        // 校验：必须同时包含日期信息和任务内容
        if (!hasDate && !hasContent) {
          this.$message.warning('未识别到有效的待办信息，请输入更详细的内容，如"明天下午3点开会讨论项目"');
          return;
        }
        if (!hasDate) {
          this.$message.warning('缺少日期信息，请在输入中包含日期，如"明天下午3点开会讨论项目"');
          return;
        }
        if (!hasContent) {
          this.$message.warning('已识别到日期，但缺少待办内容，请输入具体要做什么，如"明天下午3点开会"');
          return;
        }
        this.showOptions = true;
      } catch (e) {
        console.error('智能解析失败:', e);
        this.$message.error('解析失败，请重试');
      }
    },
    cnNumToInt(str) {
      const map = { '一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,'十':10,'十一':11,'十二':12,'零':0,'两':2 };
      return map[str] || parseInt(str) || 0;
    },

    doParse(text) {
      this.parsedTitle = text;
      this.parsedDesc = '';
      this.parsedDate = null;
      this.priorityValue = 2;
      if (!text) return;

      const now = new Date();
      let matchedDate = null;
      let matchedText = '';
      let remaining = text;

      // 时间数字：支持阿拉伯数字和中文数字
      const HOUR_RE = '(\\d{1,2}|[一二两三四五六七八九十]|[十]?[一二])';
      const MIN_RE = '(\\d{1,2}|[一二两三四五六七八九]?十?[一二三四五六七八九]?)';

      const hre = HOUR_RE;
      const mre = MIN_RE;

      const patterns = [
        { regex: new RegExp(`(今天|明天|后天|大后天|昨天|前天)\\s*(下午|上午|晚上|中午)?\\s*${hre}点(半|${mre}分)?`),
          handler: (m) => {
            const dayMap = { '今天': 0, '明天': 1, '后天': 2, '大后天': 3, '昨天': -1, '前天': -2 };
            const d = new Date(now);
            d.setDate(d.getDate() + (dayMap[m[1]] || 0));
            let hour = this.cnNumToInt(m[3]);
            if (m[2] === '下午' && hour < 12) hour += 12;
            if (m[2] === '上午' && hour === 12) hour = 0;
            if (m[2] === '晚上') hour += 12;
            d.setHours(hour, m[5] ? this.cnNumToInt(m[5]) : (m[4] === '半' ? 30 : 0), 0, 0);
            return d;
          }},
        { regex: new RegExp(`(下周)([一二三四五六日天])\\s*(下午|上午|晚上|中午)?\\s*${hre}点(半|${mre}分)?`),
          handler: (m) => {
            const dayMap = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 0, '天': 0 };
            const d = new Date(now);
            let daysUntil = dayMap[m[2]] - d.getDay();
            if (daysUntil <= 0) daysUntil += 7;
            d.setDate(d.getDate() + daysUntil);
            let hour = this.cnNumToInt(m[4]) || 9;
            if (m[3] === '下午' && hour < 12) hour += 12;
            if (m[3] === '上午' && hour === 12) hour = 0;
            if (m[3] === '晚上') hour += 12;
            d.setHours(hour, m[6] ? this.cnNumToInt(m[6]) : (m[5] === '半' ? 30 : 0), 0, 0);
            return d;
          }},
        { regex: new RegExp(`(\\d{1,2})月(\\d{1,2})[日号]\\s*(下午|上午|晚上|中午)?\\s*${hre}点(半|${mre}分)?`),
          handler: (m) => {
            const d = new Date(now.getFullYear(), parseInt(m[1]) - 1, parseInt(m[2]));
            let hour = this.cnNumToInt(m[4]) || 0;
            if (m[3] === '下午' && hour < 12) hour += 12;
            if (m[3] === '上午' && hour === 12) hour = 0;
            if (m[3] === '晚上') hour += 12;
            d.setHours(hour, m[6] ? this.cnNumToInt(m[6]) : (m[5] === '半' ? 30 : 0), 0, 0);
            return d;
          }},
        { regex: /(\d+)天后/,
          handler: (m) => { const d = new Date(now); d.setDate(d.getDate() + parseInt(m[1])); d.setHours(9,0,0,0); return d; }},
        { regex: /(\d{1,2})月(\d{1,2})[日号]/,
          handler: (m) => new Date(now.getFullYear(), parseInt(m[1]) - 1, parseInt(m[2]), 9, 0, 0) },
        { regex: /(今天|明天|后天|大后天|昨天|前天|大前天)/,
          handler: (m) => { const dayMap = { '今天': 0, '明天': 1, '后天': 2, '大后天': 3, '昨天': -1, '前天': -2, '大前天': -3 }; const d = new Date(now); d.setDate(d.getDate()+(dayMap[m[1]]||0)); d.setHours(9,0,0,0); return d; }},
        // 7a. 数字全日期 + HH:mm:ss/HH:mm: 2026-5-30 15:30:00
        { regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/,
          handler: (m) =>
            new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]),
              parseInt(m[4]), parseInt(m[5]), parseInt(m[6]) || 0) },
        // 7b. 数字全日期 + 中文时间: 2026-5-30 下午3点 / 2026-5-30下午三点半
        { regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})\s*(下午|上午|晚上|中午)?\s*(\d{1,2}|[一二两三四五六七八九十])点(半|(\d{1,2}|[一二两三四五六七八九十])分)?/,
          handler: (m) => {
            const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3]));
            let hour = m[5] ? this.cnNumToInt(m[5]) : 0;
            if (m[4] === '下午' && hour < 12) hour += 12;
            if (m[4] === '上午' && hour === 12) hour = 0;
            if (m[4] === '晚上') hour += 12;
            d.setHours(hour, m[6] === '半' ? 30 : (m[6] ? this.cnNumToInt(m[6]) : 0), 0, 0);
            return d;
          } },
        // 7. 数字全日期 无时间: 2026.5.30 / 2026-5-30 / 2026/5/30
        { regex: /(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/,
          handler: (m) => { const d = new Date(parseInt(m[1]), parseInt(m[2]) - 1, parseInt(m[3])); d.setHours(9, 0, 0, 0); return d; } },
      ];

      for (const p of patterns) {
        const match = remaining.match(p.regex);
        if (match) {
          matchedText = match[0];
          matchedDate = p.handler(match);
          remaining = remaining.replace(matchedText, '').trim();
          break;
        }
      }

      if (matchedDate) this.parsedDate = matchedDate;

      const priorityPatterns = [
        { regex: /[#＃]高[优优先]?|!!!|高优先级/, val: 3 },
        { regex: /[#＃]中[优优先]?|!!|中优先级/, val: 2 },
        { regex: /[#＃]低[优优先]?|!|低优先级/, val: 1 },
      ];
      for (const p of priorityPatterns) {
        if (p.regex.test(remaining)) {
          this.priorityValue = p.val;
          remaining = remaining.replace(p.regex, '').trim();
          break;
        }
      }

      // 标题 vs 描述
      const descSplitters = [/[和跟讨论聊说商量研究沟通确认对接汇报安排]/g, /[，,。.!！?？\n]/];
      let foundDesc = false;
      for (const splitter of descSplitters) {
        const match = remaining.match(splitter);
        if (match) {
          const idx = remaining.search(splitter);
          if (idx > 0) {
            this.parsedTitle = remaining.substring(0, idx).trim();
            this.parsedDesc = remaining.substring(idx).replace(/^[，,\s]+/, '').trim();
            foundDesc = true;
            break;
          }
        }
      }

      if (!foundDesc && remaining) {
        // 无法拆分时，主要内容作为描述，标题取前8字
        this.parsedDesc = remaining;
        this.parsedTitle = remaining.length > 8 ? remaining.substring(0, 8) + '...' : remaining;
      } else if (!remaining) {
        this.parsedTitle = text;
        this.parsedDesc = '';
      }
    },
    async confirmCreate() {
      // Re-parse from current input text in case user modified it
      this.doParse(this.inputText);
      const data = {
        userId: this.user.id,
        title: this.parsedTitle,
        description: this.parsedDesc,
        priority: this.priorityValue,
        categoryId: this.selectedCategoryId || null,
        tagIds: this.selectedTagIds,
        dueDate: this.parsedDate ? new Date(this.parsedDate).toISOString().slice(0, 19) : null,
      };
      this.creating = true;
      try {
        const result = await todoApi.create(data);
        if (result.code === 200) {
          this.$message.success('待办创建成功！');
          this.$router.push('/todos');
        } else {
          this.$message.error(result.message || '创建失败');
        }
      } catch (e) {
        this.$message.error('网络错误');
      } finally {
        this.creating = false;
      }
    },
  },
};
</script>

<style scoped>
.smart-page {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  min-height: calc(100vh - 56px);
  padding: 40px;
}
.smart-card {
  background: #fffef9;
  border: 3px solid #d8d0c8;
  box-shadow: 4px 4px 0 #c0b898;
  padding: 40px;
  max-width: 520px;
  width: 100%;
  text-align: center;
}
.smart-icon { font-size: 56px; margin-bottom: 12px; }
.smart-card h2 {
  font-family: 'Courier New', monospace;
  color: #5b4ae0;
  margin: 0 0 8px;
}
.smart-desc { color: #888; font-size: 13px; margin-bottom: 24px; }
.smart-textarea { margin-bottom: 20px; }
.smart-card >>> .el-textarea__inner {
  border: 2px solid #d0c8b8;
  background: #fffef9;
  font-size: 15px;
  font-family: 'Microsoft YaHei', sans-serif;
}
.smart-card >>> .el-textarea__inner:focus { border-color: #667eea; }

.smart-options {
  text-align: left;
  margin-top: 4px;
}
.opt-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}
.opt-label {
  font-weight: bold;
  color: #5b4ae0;
  font-family: 'Courier New', monospace;
  font-size: 13px;
  flex-shrink: 0;
  min-width: 80px;
}
.opt-picker { flex: 1; }
.opt-select { flex: 1; }

.confirm-btn {
  width: 100%;
  margin-top: 16px;
  border: 3px solid #4a5ec8;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  font-size: 15px;
  box-shadow: 3px 3px 0 #4a5ec8;
  padding: 12px;
}
.confirm-btn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 #4a5ec8; }

.smart-btn {
  width: 100%;
  border: 3px solid #4a5ec8;
  font-weight: bold;
  font-family: 'Courier New', monospace;
  font-size: 16px;
  box-shadow: 3px 3px 0 #4a5ec8;
  padding: 14px;
}
.smart-btn:hover:not(:disabled) {
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #4a5ec8;
}
</style>
