package com.pixel.todo.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DatabaseInitializer.class);

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) {
        createMenuTable();
        seedMenus();
        createCategoryTable();
        createTagTable();
        createTodoTagTable();
        createSubtaskTable();
        addCategoryIdToTodo();
    }

    private void createCategoryTable() {
        String sql = "CREATE TABLE PIXEL_CATEGORY (" +
                "id          VARCHAR2(64) PRIMARY KEY, " +
                "user_id     VARCHAR2(64) NOT NULL, " +
                "name        VARCHAR2(100) NOT NULL, " +
                "color       VARCHAR2(20) DEFAULT '#667eea', " +
                "sort_order  NUMBER(10) DEFAULT 0, " +
                "create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "is_deleted  NUMBER(1) DEFAULT 0" +
                ")";
        try {
            jdbcTemplate.execute(sql);
            // 添加表注释
            execComment("COMMENT ON TABLE PIXEL_CATEGORY IS '待办分类表'");
            // 添加列注释
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.id IS '分类ID'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.user_id IS '用户ID'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.name IS '分类名称'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.color IS '分类颜色'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.sort_order IS '排序序号'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.create_time IS '创建时间'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.update_time IS '更新时间'");
            execComment("COMMENT ON COLUMN PIXEL_CATEGORY.is_deleted IS '是否删除（0-未删除，1-已删除）'");
            log.info("PIXEL_CATEGORY 表创建成功");
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("ORA-00955")) {
                log.info("PIXEL_CATEGORY 表已存在，跳过建表");
            } else {
                log.warn("PIXEL_CATEGORY 建表异常: {}", e.getMessage());
            }
        }
    }

    private void createTagTable() {
        String sql = "CREATE TABLE PIXEL_TAG (" +
                "id          VARCHAR2(64) PRIMARY KEY, " +
                "user_id     VARCHAR2(64) NOT NULL, " +
                "name        VARCHAR2(50) NOT NULL, " +
                "color       VARCHAR2(20) DEFAULT '#e8a040', " +
                "create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "is_deleted  NUMBER(1) DEFAULT 0" +
                ")";
        try {
            jdbcTemplate.execute(sql);
            // 添加表注释
            execComment("COMMENT ON TABLE PIXEL_TAG IS '标签表'");
            // 添加列注释
            execComment("COMMENT ON COLUMN PIXEL_TAG.id IS '标签ID'");
            execComment("COMMENT ON COLUMN PIXEL_TAG.user_id IS '用户ID'");
            execComment("COMMENT ON COLUMN PIXEL_TAG.name IS '标签名称'");
            execComment("COMMENT ON COLUMN PIXEL_TAG.color IS '标签颜色'");
            execComment("COMMENT ON COLUMN PIXEL_TAG.create_time IS '创建时间'");
            execComment("COMMENT ON COLUMN PIXEL_TAG.is_deleted IS '是否删除（0-未删除，1-已删除）'");
            log.info("PIXEL_TAG 表创建成功");
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("ORA-00955")) {
                log.info("PIXEL_TAG 表已存在，跳过建表");
            } else {
                log.warn("PIXEL_TAG 建表异常: {}", e.getMessage());
            }
        }
    }

    private void createTodoTagTable() {
        String sql = "CREATE TABLE PIXEL_TODO_TAG (" +
                "todo_id VARCHAR2(64) NOT NULL, " +
                "tag_id  VARCHAR2(64) NOT NULL, " +
                "PRIMARY KEY (todo_id, tag_id)" +
                ")";
        try {
            jdbcTemplate.execute(sql);
            // 添加表注释
            execComment("COMMENT ON TABLE PIXEL_TODO_TAG IS '待办事项-标签关联表'");
            // 添加列注释
            execComment("COMMENT ON COLUMN PIXEL_TODO_TAG.todo_id IS '待办事项ID'");
            execComment("COMMENT ON COLUMN PIXEL_TODO_TAG.tag_id IS '标签ID'");
            log.info("PIXEL_TODO_TAG 表创建成功");
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("ORA-00955")) {
                log.info("PIXEL_TODO_TAG 表已存在，跳过建表");
            } else {
                log.warn("PIXEL_TODO_TAG 建表异常: {}", e.getMessage());
            }
        }
    }

    private void createSubtaskTable() {
        String sql = "CREATE TABLE PIXEL_SUBTASK (" +
                "id           VARCHAR2(64) PRIMARY KEY, " +
                "todo_id      VARCHAR2(64) NOT NULL, " +
                "title        VARCHAR2(500) NOT NULL, " +
                "is_completed NUMBER(1) DEFAULT 0, " +
                "sort_order   NUMBER(10) DEFAULT 0, " +
                "create_time  TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "is_deleted   NUMBER(1) DEFAULT 0" +
                ")";
        try {
            jdbcTemplate.execute(sql);
            // 添加表注释
            execComment("COMMENT ON TABLE PIXEL_SUBTASK IS '子任务表'");
            // 添加列注释
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.id IS '子任务ID'");
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.todo_id IS '待办事项ID'");
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.title IS '子任务标题'");
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.is_completed IS '是否完成（0-未完成，1-已完成）'");
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.sort_order IS '排序序号'");
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.create_time IS '创建时间'");
            execComment("COMMENT ON COLUMN PIXEL_SUBTASK.is_deleted IS '是否删除（0-未删除，1-已删除）'");
            log.info("PIXEL_SUBTASK 表创建成功");
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("ORA-00955")) {
                log.info("PIXEL_SUBTASK 表已存在，跳过建表");
            } else {
                log.warn("PIXEL_SUBTASK 建表异常: {}", e.getMessage());
            }
        }
    }

    private void addCategoryIdToTodo() {
        String sql = "ALTER TABLE PIXEL_TODO ADD category_id VARCHAR2(64)";
        try {
            jdbcTemplate.execute(sql);
            // 添加列注释
            execComment("COMMENT ON COLUMN PIXEL_TODO.category_id IS '分类ID'");
            log.info("PIXEL_TODO 添加 category_id 列成功");
        } catch (Exception e) {
            String msg = e.getMessage();
            if (msg != null && (msg.contains("ORA-01430") || msg.contains("ORA-01442"))) {
                log.info("PIXEL_TODO.category_id 列已存在，跳过");
            } else {
                log.warn("添加 category_id 列异常: {}", msg);
            }
        }
    }

    private void createMenuTable() {
        String sql = "CREATE TABLE PIXEL_MENU (" +
                "id          VARCHAR2(64) PRIMARY KEY, " +
                "name        VARCHAR2(100) NOT NULL, " +
                "path        VARCHAR2(200), " +
                "component   VARCHAR2(200), " +
                "icon        VARCHAR2(50), " +
                "sort_order  NUMBER(10) DEFAULT 0, " +
                "visible     NUMBER(1) DEFAULT 1, " +
                "create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP, " +
                "is_deleted  NUMBER(1) DEFAULT 0" +
                ")";
        try {
            jdbcTemplate.execute(sql);
            // 添加表注释
            execComment("COMMENT ON TABLE PIXEL_MENU IS '系统菜单表'");
            // 添加列注释
            execComment("COMMENT ON COLUMN PIXEL_MENU.id IS '菜单ID'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.name IS '菜单名称'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.path IS '路由路径'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.component IS '组件名称'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.icon IS '图标'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.sort_order IS '排序序号'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.visible IS '是否可见（0-隐藏，1-可见）'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.create_time IS '创建时间'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.update_time IS '更新时间'");
            execComment("COMMENT ON COLUMN PIXEL_MENU.is_deleted IS '是否删除（0-未删除，1-已删除）'");
            log.info("PIXEL_MENU 表创建成功");
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("ORA-00955")) {
                log.info("PIXEL_MENU 表已存在，跳过建表");
            } else {
                log.warn("建表异常: {}", e.getMessage());
            }
        }
    }

    /**
     * 执行 COMMENT ON 语句，忽略表/列已存在注释等异常
     */
    private void execComment(String sql) {
        try {
            jdbcTemplate.execute(sql);
        } catch (Exception e) {
            // 注释语句失败不影响主流程，仅记录debug日志
            log.debug("执行注释语句失败（可忽略）: {} - {}", sql, e.getMessage());
        }
    }

    private void seedMenus() {
        try {
            Integer count = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM PIXEL_MENU WHERE is_deleted = 0", Integer.class);
            if (count != null && count > 0) {
                log.info("菜单数据已存在 ({} 条)，跳过初始化", count);
                return;
            }
        } catch (Exception e) {
            log.warn("查询菜单数量异常: {}", e.getMessage());
        }

        // 雪花算法生成固定 ID：时间戳参考 2026-06-03
        String[][] menus = {
                {"1750000000000000001", "待办管理", "/todos", "TodoList", "📋", "1"},
                {"1750000000000000002", "智能识别", "/smart-input", "SmartInput", "🤖", "2"},
                {"1750000000000000003", "日历视图", "/calendar", "CalendarView", "📅", "3"},
                {"1750000000000000004", "番茄专注", "/pomodoro", "Pomodoro", "🍅", "4"},
                {"1750000000000000005", "习惯打卡", "/habits", "Habits", "✅", "5"},
        };

        for (String[] m : menus) {
            try {
                jdbcTemplate.update(
                        "INSERT INTO PIXEL_MENU (id, name, path, component, icon, sort_order, visible, is_deleted) " +
                                "VALUES (?, ?, ?, ?, ?, ?, 1, 0)",
                        m[0], m[1], m[2], m[3], m[4], Integer.parseInt(m[5]));
            } catch (Exception e) {
                log.warn("插入菜单 '{}' 失败: {}", m[1], e.getMessage());
            }
        }
        log.info("菜单种子数据初始化完成");
    }
}
