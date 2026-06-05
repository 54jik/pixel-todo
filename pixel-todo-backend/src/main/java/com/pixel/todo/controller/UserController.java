package com.pixel.todo.controller;

import com.pixel.todo.dto.ApiResponse;
import com.pixel.todo.dto.LoginRequest;
import com.pixel.todo.dto.LoginResult;
import com.pixel.todo.dto.RegisterRequest;
import com.pixel.todo.entity.User;
import com.pixel.todo.security.JwtUtils;
import com.pixel.todo.service.MenuService;
import com.pixel.todo.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import javax.validation.Valid;
import java.util.Optional;

@RestController
@RequestMapping("/api/user")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserService userService;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private MenuService menuService;

    @PostMapping("/register")
    public ApiResponse<LoginResult> register(@Valid @RequestBody RegisterRequest req) {
        User savedUser = userService.register(req);
        String token = jwtUtils.generateToken(savedUser.getId(), savedUser.getUsername());
        return ApiResponse.success(new LoginResult(savedUser, token, menuService.findAllVisible()));
    }

    @PostMapping("/login")
    public ApiResponse<LoginResult> login(@Valid @RequestBody LoginRequest req) {
        Optional<User> userOpt = userService.findByUsername(req.getUsername());
        if (!userOpt.isPresent()) {
            return ApiResponse.error("用户不存在");
        }
        User foundUser = userOpt.get();
        if (!userService.matchPassword(req.getPassword(), foundUser.getPassword())) {
            return ApiResponse.error("密码错误");
        }
        String token = jwtUtils.generateToken(foundUser.getId(), foundUser.getUsername());
        return ApiResponse.success(new LoginResult(foundUser, token, menuService.findAllVisible()));
    }

    @PostMapping("/detail/{id}")
    public ApiResponse<User> detail(@PathVariable Long id) {
        Optional<User> userOpt = userService.findById(id);
        if (!userOpt.isPresent()) {
            return ApiResponse.error("用户不存在");
        }
        return ApiResponse.success(userOpt.get());
    }

    @PostMapping("/update/{id}")
    public ApiResponse<User> update(@PathVariable Long id, @RequestBody User user) {
        Optional<User> userOpt = userService.findById(id);
        if (!userOpt.isPresent()) {
            return ApiResponse.error("用户不存在");
        }
        User existingUser = userOpt.get();
        if (user.getEmail() != null) existingUser.setEmail(user.getEmail());
        if (user.getPhone() != null) existingUser.setPhone(user.getPhone());
        return ApiResponse.success(userService.update(existingUser));
    }

    @PostMapping("/delete/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        userService.delete(id);
        return ApiResponse.success();
    }
}
