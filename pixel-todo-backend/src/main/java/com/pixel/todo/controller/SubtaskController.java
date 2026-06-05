package com.pixel.todo.controller;

import com.pixel.todo.dto.ApiResponse;
import com.pixel.todo.entity.Subtask;
import com.pixel.todo.service.SubtaskService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/subtask")
@CrossOrigin(origins = "*")
public class SubtaskController {

    @Autowired
    private SubtaskService subtaskService;

    @PostMapping("/create")
    public ApiResponse<Subtask> create(@RequestBody Subtask subtask) {
        return ApiResponse.success(subtaskService.create(subtask));
    }

    @PostMapping("/update/{id}")
    public ApiResponse<Subtask> update(@PathVariable String id, @RequestBody Subtask subtask) {
        subtask.setId(id);
        return ApiResponse.success(subtaskService.update(subtask));
    }

    @PostMapping("/toggle/{id}")
    public ApiResponse<Subtask> toggle(@PathVariable String id) {
        Subtask subtask = subtaskService.toggle(id);
        if (subtask == null) {
            return ApiResponse.error("子任务不存在");
        }
        return ApiResponse.success(subtask);
    }

    @PostMapping("/delete/{id}")
    public ApiResponse<Void> delete(@PathVariable String id) {
        subtaskService.delete(id);
        return ApiResponse.success();
    }

    @PostMapping("/list/{todoId}")
    public ApiResponse<List<Subtask>> list(@PathVariable String todoId) {
        return ApiResponse.success(subtaskService.findByTodoId(todoId));
    }
}
