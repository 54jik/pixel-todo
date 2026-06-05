package com.pixel.todo.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.pixel.todo.dto.ApiResponse;
import com.pixel.todo.dto.CreateTodoRequest;
import com.pixel.todo.entity.Todo;
import com.pixel.todo.entity.User;
import com.pixel.todo.service.TodoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/todo")
@CrossOrigin(origins = "*")
public class TodoController {

    @Autowired
    private TodoService todoService;

    @PostMapping("/create")
    public ApiResponse<Todo> create(@Valid @RequestBody CreateTodoRequest req) {
        Todo todo = new Todo();
        todo.setUserId(req.getUserId());
        todo.setTitle(req.getTitle());
        todo.setDescription(req.getDescription());
        todo.setPriority(req.getPriority() != null ? req.getPriority() : 1);
        todo.setCategoryId(req.getCategoryId());
        todo.setIsCompleted(0);
        if (req.getDueDate() != null && !req.getDueDate().isEmpty()) {
            todo.setDueDate(java.time.LocalDateTime.parse(req.getDueDate().replace("T", " ").substring(0, 19),
                    java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        }
        return ApiResponse.success(todoService.create(todo, req.getTagIds()));
    }

    @PostMapping("/list")
    public ApiResponse<IPage<Todo>> list(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String categoryId,
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "") String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder,
            @RequestParam(defaultValue = "0") int upcomingDays) {
        String userId = getCurrentUserId();
        return ApiResponse.success(todoService.findByUserId(userId, page, size, categoryId, keyword, sortBy, sortOrder, upcomingDays));
    }

    @PostMapping("/list/status/{status}")
    public ApiResponse<IPage<Todo>> listByStatus(
            @PathVariable Integer status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "") String categoryId,
            @RequestParam(defaultValue = "") String keyword,
            @RequestParam(defaultValue = "") String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder,
            @RequestParam(defaultValue = "0") int upcomingDays) {
        String userId = getCurrentUserId();
        return ApiResponse.success(todoService.findByUserIdAndStatus(userId, status, page, size, categoryId, keyword, sortBy, sortOrder, upcomingDays));
    }

    @PostMapping("/detail/{id}")
    public ApiResponse<Todo> detail(@PathVariable String id) {
        Optional<Todo> todoOpt = todoService.findById(id);
        if (!todoOpt.isPresent()) {
            return ApiResponse.error("待办事项不存在");
        }
        return ApiResponse.success(todoOpt.get());
    }

    @PostMapping("/update/{id}")
    public ApiResponse<Todo> update(@PathVariable String id, @RequestBody Todo todo) {
        Optional<Todo> todoOpt = todoService.findById(id);
        if (!todoOpt.isPresent()) {
            return ApiResponse.error("待办事项不存在");
        }
        Todo existingTodo = todoOpt.get();
        if (todo.getTitle() != null) existingTodo.setTitle(todo.getTitle());
        if (todo.getDescription() != null) existingTodo.setDescription(todo.getDescription());
        if (todo.getPriority() != null) existingTodo.setPriority(todo.getPriority());
        if (todo.getDueDate() != null) existingTodo.setDueDate(todo.getDueDate());
        if (todo.getIsCompleted() != null) existingTodo.setIsCompleted(todo.getIsCompleted());
        if (todo.getCategoryId() != null) existingTodo.setCategoryId(todo.getCategoryId());
        return ApiResponse.success(todoService.update(existingTodo, todo.getTagIds()));
    }

    @PostMapping("/toggle/{id}")
    public ApiResponse<Todo> toggle(@PathVariable String id) {
        Todo todo = todoService.toggleComplete(id);
        if (todo == null) {
            return ApiResponse.error("待办事项不存在");
        }
        return ApiResponse.success(todo);
    }

    @PostMapping("/delete/{id}")
    public ApiResponse<Void> delete(@PathVariable String id) {
        todoService.delete(id);
        return ApiResponse.success();
    }

    @PostMapping("/upcoming")
    public ApiResponse<List<Todo>> upcoming() {
        List<Todo> list = todoService.findUpcoming(getCurrentUserId());
        System.out.println("Upcoming todos count: " + list.size());
        for (Todo t : list) {
            System.out.println("  - " + t.getTitle() + " due: " + t.getDueDate());
        }
        return ApiResponse.success(list);
    }

    @PostMapping("/calendar")
    public ApiResponse<List<Todo>> calendar(
            @RequestParam String startDate,
            @RequestParam String endDate) {
        String userId = getCurrentUserId();
        return ApiResponse.success(todoService.findByDateRange(userId, startDate, endDate));
    }

    private String getCurrentUserId() {
        User user = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return user.getId();
    }
}
