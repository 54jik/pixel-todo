package com.pixel.todo.controller;

import com.pixel.todo.dto.ApiResponse;
import com.pixel.todo.dto.CreateTagRequest;
import com.pixel.todo.entity.Tag;
import com.pixel.todo.entity.User;
import com.pixel.todo.service.TagService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/api/tag")
@CrossOrigin(origins = "*")
public class TagController {

    @Autowired
    private TagService tagService;

    @PostMapping("/list")
    public ApiResponse<List<Tag>> list() {
        return ApiResponse.success(tagService.findByUserId(getCurrentUserId()));
    }

    @PostMapping("/create")
    public ApiResponse<Tag> create(@Valid @RequestBody CreateTagRequest req) {
        return ApiResponse.success(tagService.create(getCurrentUserId(), req));
    }

    @PostMapping("/delete/{id}")
    public ApiResponse<Void> delete(@PathVariable String id) {
        tagService.delete(id);
        return ApiResponse.success();
    }

    private String getCurrentUserId() {
        User user = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        return user.getId();
    }
}
