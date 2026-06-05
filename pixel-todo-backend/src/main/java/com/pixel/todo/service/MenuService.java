package com.pixel.todo.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.pixel.todo.entity.Menu;
import com.pixel.todo.mapper.MenuMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MenuService {

    @Autowired
    private MenuMapper menuMapper;

    public List<Menu> findAllVisible() {
        LambdaQueryWrapper<Menu> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Menu::getVisible, 1)
               .eq(Menu::getIsDeleted, 0)
               .orderByAsc(Menu::getSortOrder);
        return menuMapper.selectList(wrapper);
    }
}
