package com.pixel.todo.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.pixel.todo.entity.Category;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CategoryMapper extends BaseMapper<Category> {
}
