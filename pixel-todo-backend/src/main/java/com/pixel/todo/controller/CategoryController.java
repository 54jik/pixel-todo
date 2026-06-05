package com.pixel.todo.controller;

import com.pixel.todo.dto.ApiResponse;
import com.pixel.todo.dto.CreateCategoryRequest;
import com.pixel.todo.entity.Category;
import com.pixel.todo.entity.User;
import com.pixel.todo.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/category")
@CrossOrigin(origins = "*")
public class CategoryController {

    @Autowired
    private CategoryService categoryService;

    @PostMapping("/list")
    public ApiResponse<List<Category>> list() {
        return ApiResponse.success(categoryService.findByUserId(getCurrentUserId()));
    }

    @PostMapping("/create")
    public ApiResponse<Category> create(@Valid @RequestBody CreateCategoryRequest req) {
        return ApiResponse.success(categoryService.create(getCurrentUserId(), req));
    }

    @PostMapping("/update/{id}")
    public ApiResponse<Category> update(@PathVariable String id, @RequestBody Category req) {
        Category updated = categoryService.update(id, req);
        if (updated == null) {
            return ApiResponse.error("分类不存在");
        }
        return ApiResponse.success(updated);
    }

    @PostMapping("/delete/{id}")
    public ApiResponse<Void> delete(@PathVariable String id) {
        categoryService.delete(id);
        return ApiResponse.success();
    }

    private String getCurrentUserId() {
        User user = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return user.getId();
    }
}
