package com.pixel.todo.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.pixel.todo.entity.Subtask;
import com.pixel.todo.entity.Tag;
import com.pixel.todo.entity.Todo;
import com.pixel.todo.entity.TodoTag;
import com.pixel.todo.mapper.TodoMapper;
import com.pixel.todo.mapper.TodoTagMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class TodoService {

    @Autowired
    private TodoMapper todoMapper;

    @Autowired
    private TodoTagMapper todoTagMapper;

    @Autowired
    private TagService tagService;

    @Autowired
    private SubtaskService subtaskService;

    public Todo create(Todo todo) {
        return create(todo, null);
    }

    public Todo create(Todo todo, List<String> tagIds) {
        todo.setIsDeleted(0);
        todoMapper.insert(todo);
        syncTags(todo.getId(), tagIds);
        return todo;
    }

    public IPage<Todo> findByUserId(String userId, int page, int size,
                                     String categoryId, String keyword, String sortBy, String sortOrder,
                                     int upcomingDays) {
        LambdaQueryWrapper<Todo> wrapper = new LambdaQueryWrapper<Todo>()
                .eq(Todo::getUserId, userId)
                .eq(Todo::getIsDeleted, 0);
        applyCategoryFilter(wrapper, categoryId);
        applyKeywordFilter(wrapper, keyword);
        applySort(wrapper, sortBy, sortOrder);
        applyUpcomingFilter(wrapper, upcomingDays);
        IPage<Todo> result = todoMapper.selectPage(new Page<>(page, size), wrapper);
        enrichWithTags(result.getRecords());
        enrichWithSubtasks(result.getRecords());
        return result;
    }

    public IPage<Todo> findByUserIdAndStatus(String userId, Integer isCompleted, int page, int size,
                                              String categoryId, String keyword, String sortBy, String sortOrder,
                                              int upcomingDays) {
        LambdaQueryWrapper<Todo> wrapper = new LambdaQueryWrapper<Todo>()
                .eq(Todo::getUserId, userId)
                .eq(Todo::getIsCompleted, isCompleted)
                .eq(Todo::getIsDeleted, 0);
        applyCategoryFilter(wrapper, categoryId);
        applyKeywordFilter(wrapper, keyword);
        applySort(wrapper, sortBy, sortOrder);
        applyUpcomingFilter(wrapper, upcomingDays);
        IPage<Todo> result = todoMapper.selectPage(new Page<>(page, size), wrapper);
        enrichWithTags(result.getRecords());
        return result;
    }

    private void applyUpcomingFilter(LambdaQueryWrapper<Todo> wrapper, int upcomingDays) {
        if (upcomingDays > 0) {
            LocalDateTime now = LocalDateTime.now();
            wrapper.isNotNull(Todo::getDueDate)
                   .le(Todo::getDueDate, now.plusDays(upcomingDays))
                   .eq(Todo::getIsCompleted, 0);
        }
    }

    private void applyCategoryFilter(LambdaQueryWrapper<Todo> wrapper, String categoryId) {
        if (categoryId != null && !categoryId.isEmpty()) {
            wrapper.eq(Todo::getCategoryId, categoryId);
        }
    }

    private void applyKeywordFilter(LambdaQueryWrapper<Todo> wrapper, String keyword) {
        if (keyword != null && !keyword.isEmpty()) {
            wrapper.and(w -> w.like(Todo::getTitle, keyword).or().like(Todo::getDescription, keyword));
        }
    }

    private void applySort(LambdaQueryWrapper<Todo> wrapper, String sortBy, String sortOrder) {
        boolean asc = "asc".equalsIgnoreCase(sortOrder);
        if ("priority".equals(sortBy)) {
            if (asc) wrapper.orderByAsc(Todo::getPriority);
            else wrapper.orderByDesc(Todo::getPriority);
        } else if ("dueDate".equals(sortBy)) {
            if (asc) wrapper.orderByAsc(Todo::getDueDate);
            else wrapper.orderByDesc(Todo::getDueDate);
        } else {
            // default: createTime
            if (asc) wrapper.orderByAsc(Todo::getCreateTime);
            else wrapper.orderByDesc(Todo::getCreateTime);
        }
    }

    public Optional<Todo> findById(String id) {
        Todo todo = todoMapper.selectOne(new LambdaQueryWrapper<Todo>()
                .eq(Todo::getId, id)
                .eq(Todo::getIsDeleted, 0));
        if (todo != null) {
            enrichWithTags(Collections.singletonList(todo));
            enrichWithSubtasks(Collections.singletonList(todo));
        }
        return Optional.ofNullable(todo);
    }

    public Todo update(Todo todo) {
        return update(todo, null);
    }

    public Todo update(Todo todo, List<String> tagIds) {
        todoMapper.updateById(todo);
        syncTags(todo.getId(), tagIds);
        return todo;
    }

    public void delete(String id) {
        Todo todo = todoMapper.selectOne(new LambdaQueryWrapper<Todo>()
                .eq(Todo::getId, id)
                .eq(Todo::getIsDeleted, 0));
        if (todo != null) {
            todo.setIsDeleted(1);
            todoMapper.updateById(todo);
            // 清理关联
            todoTagMapper.delete(new LambdaQueryWrapper<TodoTag>()
                    .eq(TodoTag::getTodoId, id));
        }
    }

    public Todo toggleComplete(String id) {
        Todo todo = todoMapper.selectOne(new LambdaQueryWrapper<Todo>()
                .eq(Todo::getId, id)
                .eq(Todo::getIsDeleted, 0));
        if (todo != null) {
            todo.setIsCompleted(todo.getIsCompleted() == null || todo.getIsCompleted() == 0 ? 1 : 0);
            todoMapper.updateById(todo);
        }
        return todo;
    }

    // ===== 标签同步与富化 =====

    public List<Todo> findUpcoming(String userId) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime threeDaysLater = now.plusDays(3);
        List<Todo> todos = todoMapper.selectList(new LambdaQueryWrapper<Todo>()
                .eq(Todo::getUserId, userId)
                .eq(Todo::getIsCompleted, 0)
                .eq(Todo::getIsDeleted, 0)
                .isNotNull(Todo::getDueDate)
                .le(Todo::getDueDate, threeDaysLater)
                .orderByAsc(Todo::getDueDate));
        enrichWithTags(todos);
        enrichWithSubtasks(todos);
        return todos;
    }

    public List<Todo> findByDateRange(String userId, String startDate, String endDate) {
        LocalDateTime start = LocalDateTime.parse(startDate);
        LocalDateTime end = LocalDateTime.parse(endDate);
        List<Todo> todos = todoMapper.selectList(new LambdaQueryWrapper<Todo>()
                .eq(Todo::getUserId, userId)
                .eq(Todo::getIsDeleted, 0)
                .isNotNull(Todo::getDueDate)
                .ge(Todo::getDueDate, start)
                .le(Todo::getDueDate, end)
                .orderByAsc(Todo::getDueDate));
        enrichWithTags(todos);
        enrichWithSubtasks(todos);
        return todos;
    }

    public void syncTags(String todoId, List<String> tagIds) {
        if (tagIds == null) {
            return;
        }
        // 先删后插
        todoTagMapper.delete(new LambdaQueryWrapper<TodoTag>()
                .eq(TodoTag::getTodoId, todoId));
        for (String tagId : tagIds) {
            if (tagId != null && !tagId.isEmpty()) {
                TodoTag tt = new TodoTag();
                tt.setTodoId(todoId);
                tt.setTagId(tagId);
                todoTagMapper.insert(tt);
            }
        }
    }

    public void enrichWithTags(List<Todo> todos) {
        if (todos == null || todos.isEmpty()) {
            return;
        }
        List<String> todoIds = todos.stream().map(Todo::getId).collect(Collectors.toList());
        Map<String, List<Tag>> tagMap = tagService.findTagsByTodoIds(todoIds);
        for (Todo todo : todos) {
            todo.setTags(tagMap.getOrDefault(todo.getId(), Collections.emptyList()));
        }
    }

    public void enrichWithSubtasks(List<Todo> todos) {
        if (todos == null || todos.isEmpty()) return;
        List<String> todoIds = todos.stream().map(Todo::getId).collect(Collectors.toList());
        Map<String, List<Subtask>> subtaskMap = subtaskService.findByTodoIds(todoIds);
        for (Todo todo : todos) {
            todo.setSubtasks(subtaskMap.getOrDefault(todo.getId(), Collections.emptyList()));
        }
    }
}
