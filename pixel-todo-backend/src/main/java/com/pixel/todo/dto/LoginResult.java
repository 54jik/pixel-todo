package com.pixel.todo.dto;

import com.pixel.todo.entity.Menu;
import com.pixel.todo.entity.User;

import java.util.List;

public class LoginResult {

    private User user;
    private String token;
    private List<Menu> menus;

    public LoginResult(User user, String token, List<Menu> menus) {
        this.user = user;
        this.token = token;
        this.menus = menus;
    }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public List<Menu> getMenus() { return menus; }
    public void setMenus(List<Menu> menus) { this.menus = menus; }
}
