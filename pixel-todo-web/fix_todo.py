import sys
filepath = r"C:\Users\Administrator\Desktop\像素待办App可行性研究报告\pixel-todo-web\src\views\TodoList.vue"
with open(filepath, "r", encoding="utf-8") as f:
    content = f.read()

old_msg1 = "this.$message.warning('请输入更多有效信息');"
new_msg1 = "this.$message.warning('已识别到日期信息，但缺少任务内容，请输入具体要做什么');"
content = content.replace(old_msg1, new_msg1)

old_msg2 = "this.$message.warning('请输入日期信息');"
new_msg2 = "this.$message.warning('缺少日期信息，请在标题中包含日期，如\u201c明天下午3点开会\u201d');"
content = content.replace(old_msg2, new_msg2)

old_hint_stub = "this.smartHint = `已识别"
idx = content.find(old_hint_stub)
if idx > 0:
    # Find the closing of this block: look for "},\n    cnNumToInt"
    close_marker = "},\n    cnNumToInt"
    close_idx = content.find(close_marker, idx)
    if close_idx > 0:
        end_of_block = close_idx + len(close_marker)
        block_before = content[idx:close_idx]
        block_after = "},\n    cnNumToInt"
        new_block = block_before.rstrip() + "\n      } else if (!this.todoForm.id) {\n        this.smartHint = '未识别到日期信息，请在标题中包含日期（如\u201c明天下午3点开会\u201d）';\n      }\n    " + block_after
        content = content[:idx] + new_block + content[end_of_block:]

with open(filepath, "w", encoding="utf-8") as f:
    f.write(content)

print("TodoList.vue updated successfully")
