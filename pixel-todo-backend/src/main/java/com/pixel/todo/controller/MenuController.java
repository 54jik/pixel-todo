package com.pixel.todo.controller;

import com.pixel.todo.dto.ApiResponse;
import com.pixel.todo.entity.Menu;
import com.pixel.todo.service.MenuService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/menu")
@CrossOrigin(origins = "*")
public class MenuController {

    @Autowired
    private MenuService menuService;

    @PostMapping("/list")
    public ApiResponse<List<Menu>> list() {
        return ApiResponse.success(menuService.findAllVisible());
    }
}
