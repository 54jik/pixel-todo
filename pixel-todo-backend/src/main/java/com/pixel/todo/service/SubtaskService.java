package com.pixel.todo.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.pixel.todo.entity.Subtask;
import com.pixel.todo.mapper.SubtaskMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SubtaskService {

    @Autowired
    private SubtaskMapper subtaskMapper;

    public Subtask create(Subtask subtask) {
        subtask.setIsCompleted(0);
        subtask.setIsDeleted(0);
        if (subtask.getSortOrder() == null) {
            subtask.setSortOrder(0);
        }
        subtaskMapper.insert(subtask);
        return subtask;
    }

    public Subtask update(Subtask subtask) {
        subtaskMapper.updateById(subtask);
        return subtask;
    }

    public Subtask toggle(String id) {
        Subtask subtask = subtaskMapper.selectById(id);
        if (subtask != null) {
            subtask.setIsCompleted(subtask.getIsCompleted() == null || subtask.getIsCompleted() == 0 ? 1 : 0);
            subtaskMapper.updateById(subtask);
        }
        return subtask;
    }

    public void delete(String id) {
        Subtask subtask = subtaskMapper.selectById(id);
        if (subtask != null) {
            subtask.setIsDeleted(1);
            subtaskMapper.updateById(subtask);
        }
    }

    public List<Subtask> findByTodoId(String todoId) {
        return subtaskMapper.selectList(new LambdaQueryWrapper<Subtask>()
                .eq(Subtask::getTodoId, todoId)
                .eq(Subtask::getIsDeleted, 0)
                .orderByAsc(Subtask::getSortOrder));
    }

    /** 批量查询：todoId → List<Subtask> */
    public Map<String, List<Subtask>> findByTodoIds(List<String> todoIds) {
        if (todoIds == null || todoIds.isEmpty()) {
            return java.util.Collections.emptyMap();
        }
        List<Subtask> all = subtaskMapper.selectList(new LambdaQueryWrapper<Subtask>()
                .in(Subtask::getTodoId, todoIds)
                .eq(Subtask::getIsDeleted, 0)
                .orderByAsc(Subtask::getSortOrder));
        return all.stream().collect(Collectors.groupingBy(Subtask::getTodoId));
    }

    /** 删除指定 todo 下所有子任务（软删除） */
    public void deleteByTodoId(String todoId) {
        List<Subtask> list = findByTodoId(todoId);
        for (Subtask s : list) {
            s.setIsDeleted(1);
            subtaskMapper.updateById(s);
        }
    }
}
